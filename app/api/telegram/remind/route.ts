import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";
import { sendTelegramMessage, formatDailyReminder } from "@/lib/telegram";

/**
 * POST /api/telegram/remind
 * Sends a Sadhana reminder to one or all users who haven't filled today.
 * Admin only.
 *
 * Body:
 *   { target: "all" }              — sends to all users missing today's entry
 *   { target: "user", userId: "" } — sends to one specific user
 */
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { target, userId } = body;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const today = new Date().toISOString().split("T")[0];

  if (target === "user" && userId) {
    // Send to one specific user
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("id, telegram_chat_id, display_name, username")
      .eq("id", userId)
      .single();

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    if (!user.telegram_chat_id) {
      return NextResponse.json(
        { success: false, error: "User has not linked Telegram." },
        { status: 400 }
      );
    }

    const result = await sendTelegramMessage(
      user.telegram_chat_id,
      formatDailyReminder(user.display_name || user.username, appUrl)
    );

    return NextResponse.json({
      success: result.ok,
      sent: result.ok ? 1 : 0,
      error: result.error,
      recipient: user.display_name || user.username,
    });
  }

  // target === "all" — remind everyone missing today
  const { data: users } = await supabaseAdmin
    .from("users")
    .select("id, username, display_name, telegram_chat_id")
    .eq("account_approved", true)
    .eq("is_admin", false)
    .not("telegram_chat_id", "is", null);

  if (!users || users.length === 0) {
    return NextResponse.json({ success: true, sent: 0, skipped: 0, message: "No eligible users." });
  }

  // Find who already submitted today
  const { data: todayLogs } = await supabaseAdmin
    .from("sadhana_logs")
    .select("user_id")
    .eq("log_date", today);

  const submittedIds = new Set((todayLogs || []).map((l) => l.user_id));

  const results: Array<{ username: string; status: string; error?: string }> = [];

  for (const user of users) {
    if (submittedIds.has(user.id)) {
      results.push({ username: user.username, status: "skipped (already filled)" });
      continue;
    }

    const result = await sendTelegramMessage(
      user.telegram_chat_id!,
      formatDailyReminder(user.display_name || user.username, appUrl)
    );

    results.push({
      username: user.username,
      status: result.ok ? "sent" : "failed",
      error: result.error,
    });
  }

  const sent = results.filter((r) => r.status === "sent").length;
  const skipped = results.filter((r) => r.status.startsWith("skipped")).length;
  const failed = results.filter((r) => r.status === "failed").length;

  return NextResponse.json({
    success: true,
    sent,
    skipped,
    failed,
    total: users.length,
    date: today,
    details: results,
  });
}
