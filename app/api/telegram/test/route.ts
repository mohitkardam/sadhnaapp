import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getSessionFromRequest } from "@/lib/auth";
import { sendTelegramMessage, validateBotToken, formatTestMessage } from "@/lib/telegram";

/**
 * POST /api/telegram/test
 * Sends a test Telegram message to verify the bot is working.
 * Admin only.
 *
 * Body:
 *   { target: "admin" }                   — sends to TELEGRAM_ADMIN_CHAT_ID
 *   { target: "user", userId: "uuid" }     — sends to a specific user's chat_id
 *   { target: "chatId", chatId: 123456 }   — sends to any raw chat ID
 */
export async function POST(req: NextRequest) {
  const session = await getSessionFromRequest(req);
  if (!session?.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { target, userId, chatId: rawChatId } = body;

  // Validate bot token first
  const botInfo = await validateBotToken();
  if (!botInfo.ok) {
    return NextResponse.json(
      {
        success: false,
        error: `Bot token invalid: ${botInfo.error}`,
        hint: "Check TELEGRAM_BOT_TOKEN in .env.local",
      },
      { status: 400 }
    );
  }

  const testMsg = formatTestMessage(botInfo.botName || "SadhnaApp Bot");
  let chatIdToSend: number | string | null = null;
  let recipientName = "";

  if (target === "admin") {
    if (!process.env.TELEGRAM_ADMIN_CHAT_ID || process.env.TELEGRAM_ADMIN_CHAT_ID === "123456789") {
      return NextResponse.json(
        {
          success: false,
          error: "TELEGRAM_ADMIN_CHAT_ID not configured in .env.local",
          hint: "Get your chat ID by messaging @userinfobot on Telegram",
        },
        { status: 400 }
      );
    }
    chatIdToSend = process.env.TELEGRAM_ADMIN_CHAT_ID;
    recipientName = "Admin";
  } else if (target === "user" && userId) {
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("telegram_chat_id, display_name, username")
      .eq("id", userId)
      .single();

    if (!user?.telegram_chat_id) {
      return NextResponse.json(
        {
          success: false,
          error: "This user has not linked their Telegram account yet.",
          hint: "Ask the user to click 'Link Telegram' on their dashboard.",
        },
        { status: 400 }
      );
    }
    chatIdToSend = user.telegram_chat_id;
    recipientName = user.display_name || user.username;
  } else if (target === "chatId" && rawChatId) {
    chatIdToSend = rawChatId;
    recipientName = `Chat ID ${rawChatId}`;
  } else {
    return NextResponse.json({ error: "Invalid target. Use 'admin', 'user', or 'chatId'." }, { status: 400 });
  }

  const result = await sendTelegramMessage(chatIdToSend, testMsg);

  if (result.ok) {
    return NextResponse.json({
      success: true,
      message: `✅ Test message sent to ${recipientName}`,
      chatId: chatIdToSend,
    });
  }

  return NextResponse.json(
    {
      success: false,
      error: result.error,
      chatId: chatIdToSend,
      hint:
        result.error?.includes("chat not found") || result.error?.includes("400")
          ? "The chat ID is wrong or the user has never started the bot. Ask them to send /start to your bot first."
          : "Check your bot token and try again.",
    },
    { status: 500 }
  );
}
