import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendTelegramMessage, formatDailyReminder } from "@/lib/telegram";

/**
 * GET /api/cron/daily-reminder
 * Triggered by Vercel Cron at 9:00 PM IST (15:30 UTC).
 * Sends reminder to every approved user who hasn't filled Sadhana today.
 */
export async function GET(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date().toISOString().split("T")[0];
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";

  const { data: users } = await supabaseAdmin
    .from("users")
    .select("id, username, display_name, telegram_chat_id")
    .eq("account_approved", true)
    .eq("is_admin", false)
    .not("telegram_chat_id", "is", null);

  if (!users || users.length === 0) {
    return NextResponse.json({ sent: 0, message: "No eligible users." });
  }

  const { data: todayLogs } = await supabaseAdmin
    .from("sadhana_logs")
    .select("user_id")
    .eq("log_date", today);

  const submittedIds = new Set((todayLogs || []).map((l) => l.user_id));

  let sent = 0;
  for (const user of users) {
    if (!submittedIds.has(user.id) && user.telegram_chat_id) {
      await sendTelegramMessage(
        user.telegram_chat_id,
        formatDailyReminder(user.display_name || user.username, appUrl)
      );
      sent++;
    }
  }

  return NextResponse.json({ success: true, sent, total: users.length, date: today });
}
