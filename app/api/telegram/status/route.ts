import { NextRequest, NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { validateBotToken, getWebhookInfo } from "@/lib/telegram";

/**
 * GET /api/telegram/status
 * Returns bot token validity, webhook registration status, and config summary.
 * Admin only.
 */
export async function GET(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const tokenSet = !!process.env.TELEGRAM_BOT_TOKEN &&
    process.env.TELEGRAM_BOT_TOKEN !== "7123456789:AAF-your-bot-token-here";

  const adminChatIdSet = !!process.env.TELEGRAM_ADMIN_CHAT_ID &&
    process.env.TELEGRAM_ADMIN_CHAT_ID !== "123456789";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";

  if (!tokenSet) {
    return NextResponse.json({
      configured: false,
      tokenSet: false,
      adminChatIdSet,
      appUrl,
      message: "TELEGRAM_BOT_TOKEN not set in .env.local",
    });
  }

  const [botInfo, webhookInfo] = await Promise.all([
    validateBotToken(),
    getWebhookInfo(),
  ]);

  return NextResponse.json({
    configured: botInfo.ok,
    tokenSet: true,
    adminChatIdSet,
    appUrl,
    bot: botInfo.ok
      ? { name: botInfo.botName, username: botInfo.username }
      : { error: botInfo.error },
    webhook: webhookInfo.ok
      ? {
          url: webhookInfo.url || "(not set)",
          pendingUpdates: webhookInfo.pendingUpdateCount,
          lastError: webhookInfo.lastError || null,
          isSet: !!webhookInfo.url,
        }
      : { error: webhookInfo.error },
  });
}
