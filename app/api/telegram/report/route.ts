import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";
import { sendTelegramMessage, formatWeeklyReport } from "@/lib/telegram";

/**
 * POST /api/telegram/report
 * Instantly generates and sends a Sadhana report — for testing.
 * Admin only.
 *
 * Body options:
 *   { target: "all", days: 7 }                        — report for all users, last N days
 *   { target: "user", userId: "uuid", days: 7 }       — report for one user
 *   { target: "admin", userId: "uuid", days: 7 }      — send one user's report to admin chat
 *
 * "days" defaults to 7. Set to 1 or 2 for quick testing.
 */
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { target, userId, days: rawDays } = body;
  const days: number = Math.min(Math.max(parseInt(rawDays) || 7, 1), 30);

  const today = new Date();
  const fromDate = new Date(today);
  fromDate.setDate(today.getDate() - days + 1);
  const toStr = today.toISOString().split("T")[0];
  const fromStr = fromDate.toISOString().split("T")[0];

  async function buildAndSendReport(
    user: { id: string; username: string; display_name: string | null },
    chatIds: number[],
    label: string
  ): Promise<{ ok: boolean; error?: string }> {
    const { data: logs } = await supabaseAdmin
      .from("sadhana_logs")
      .select("log_date, selected_data")
      .eq("user_id", user.id)
      .gte("log_date", fromStr)
      .lte("log_date", toStr)
      .order("log_date", { ascending: true });

    const report = formatWeeklyReport(
      user.username,
      user.display_name || user.username,
      logs || [],
      fromStr,
      toStr
    );

    let anyFailed = false;
    for (const chatId of chatIds) {
      const result = await sendTelegramMessage(chatId, report);
      if (!result.ok) anyFailed = true;
    }
    return { ok: !anyFailed };
  }

  // ── Send to admin chat (for testing a specific user's report) ──────────────
  if (target === "admin") {
    if (!process.env.TELEGRAM_ADMIN_CHAT_ID || process.env.TELEGRAM_ADMIN_CHAT_ID === "123456789") {
      return NextResponse.json(
        { success: false, error: "TELEGRAM_ADMIN_CHAT_ID not set in .env.local" },
        { status: 400 }
      );
    }

    if (!userId) {
      return NextResponse.json({ error: "userId required for target=admin" }, { status: 400 });
    }

    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, username, display_name")
      .eq("id", userId)
      .single();

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const result = await buildAndSendReport(
      user,
      [parseInt(process.env.TELEGRAM_ADMIN_CHAT_ID!)],
      "admin"
    );

    return NextResponse.json({
      success: result.ok,
      message: result.ok
        ? `✅ Report for ${user.display_name || user.username} sent to your Telegram.`
        : `❌ Failed: ${result.error}`,
      period: `${fromStr} to ${toStr}`,
      days,
    });
  }

  // ── Send to a specific user's counsellors ──────────────────────────────────
  if (target === "user" && userId) {
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, username, display_name")
      .eq("id", userId)
      .single();

    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const { data: assignments } = await supabaseAdmin
      .from("counsellor_assignments")
      .select("counsellor:counsellor_id(telegram_chat_id, username)")
      .eq("mentee_id", userId)
      .eq("admin_approved", true)
      .eq("counsellor_approved", true);

    const chatIds = (assignments || [])
      .map((a) => (a.counsellor as { telegram_chat_id?: number } | null)?.telegram_chat_id)
      .filter(Boolean) as number[];

    if (chatIds.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No counsellors have linked their Telegram for this user.",
          hint: "Ask counsellors to click 'Link Telegram' on their dashboard.",
        },
        { status: 400 }
      );
    }

    const result = await buildAndSendReport(user, chatIds, "counsellors");
    return NextResponse.json({
      success: result.ok,
      message: result.ok
        ? `✅ Report for ${user.display_name || user.username} sent to ${chatIds.length} counsellor(s).`
        : `❌ Partial failure`,
      period: `${fromStr} to ${toStr}`,
      days,
    });
  }

  // ── Send all users' reports to their counsellors ───────────────────────────
  if (target === "all") {
    const { data: users } = await supabaseAdmin
      .from("users")
      .select("id, username, display_name")
      .eq("account_approved", true)
      .eq("is_admin", false);

    if (!users || users.length === 0) {
      return NextResponse.json({ success: true, sent: 0, message: "No users." });
    }

    const results: Array<{ username: string; reportsSent: number; error?: string }> = [];

    for (const user of users) {
      const { data: assignments } = await supabaseAdmin
        .from("counsellor_assignments")
        .select("counsellor:counsellor_id(telegram_chat_id)")
        .eq("mentee_id", user.id)
        .eq("admin_approved", true)
        .eq("counsellor_approved", true);

      const chatIds = (assignments || [])
        .map((a) => (a.counsellor as { telegram_chat_id?: number } | null)?.telegram_chat_id)
        .filter(Boolean) as number[];

      if (chatIds.length === 0) {
        results.push({ username: user.username, reportsSent: 0, error: "No counsellor Telegram" });
        continue;
      }

      let sent = 0;
      const { data: logs } = await supabaseAdmin
        .from("sadhana_logs")
        .select("log_date, selected_data")
        .eq("user_id", user.id)
        .gte("log_date", fromStr)
        .lte("log_date", toStr)
        .order("log_date", { ascending: true });

      const report = formatWeeklyReport(
        user.username,
        user.display_name || user.username,
        logs || [],
        fromStr,
        toStr
      );

      for (const chatId of chatIds) {
        const r = await sendTelegramMessage(chatId, report);
        if (r.ok) sent++;
      }

      results.push({ username: user.username, reportsSent: sent });
    }

    const totalSent = results.reduce((s, r) => s + r.reportsSent, 0);
    return NextResponse.json({
      success: true,
      totalReportsSent: totalSent,
      userCount: users.length,
      period: `${fromStr} to ${toStr}`,
      days,
      details: results,
    });
  }

  return NextResponse.json({ error: "Invalid target. Use 'admin', 'user', or 'all'." }, { status: 400 });
}
