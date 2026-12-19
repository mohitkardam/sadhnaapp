import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendTelegramMessage, formatWeeklyReport } from "@/lib/telegram";

/**
 * GET /api/cron/weekly-report
 * Triggered by Vercel Cron every Sunday at 8:00 PM IST (14:30 UTC).
 * Sends 7-day Sadhana report to each user's assigned counsellors.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 6);
  const toStr = today.toISOString().split("T")[0];
  const fromStr = sevenDaysAgo.toISOString().split("T")[0];

  const { data: users } = await supabaseAdmin
    .from("users")
    .select("id, username, display_name")
    .eq("account_approved", true)
    .eq("is_admin", false);

  if (!users || users.length === 0) {
    return NextResponse.json({ sent: 0, message: "No users." });
  }

  let reportsSent = 0;

  for (const user of users) {
    const { data: logs } = await supabaseAdmin
      .from("sadhana_logs")
      .select("log_date, selected_data")
      .eq("user_id", user.id)
      .gte("log_date", fromStr)
      .lte("log_date", toStr)
      .order("log_date", { ascending: true });

    const { data: assignments } = await supabaseAdmin
      .from("counsellor_assignments")
      .select("counsellor:counsellor_id(telegram_chat_id)")
      .eq("mentee_id", user.id)
      .eq("admin_approved", true)
      .eq("counsellor_approved", true);

    const report = formatWeeklyReport(
      user.username,
      user.display_name || user.username,
      logs || [],
      fromStr,
      toStr
    );

    for (const assignment of assignments || []) {
      const c = assignment.counsellor as { telegram_chat_id?: number } | null;
      if (c?.telegram_chat_id) {
        await sendTelegramMessage(c.telegram_chat_id, report);
        reportsSent++;
      }
    }
  }

  return NextResponse.json({ success: true, reportsSent, period: `${fromStr} to ${toStr}` });
}
