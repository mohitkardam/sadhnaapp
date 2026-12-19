import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { sendTelegramMessage } from "@/lib/telegram";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = body.message;

    if (!message) return NextResponse.json({ ok: true });

    const chatId = message.chat?.id;
    const text: string = message.text || "";

    if (text.startsWith("/start")) {
      const parts = text.split(" ");
      const userId = parts[1]; // passed as deep-link param

      if (userId) {
        // Save chat_id to user
        const { error } = await supabaseAdmin
          .from("users")
          .update({ telegram_chat_id: chatId })
          .eq("id", userId);

        if (!error) {
          await sendTelegramMessage(
            chatId,
            `🕉️ <b>Hare Krishna!</b>\n\nYour Telegram has been linked successfully! 🙏\n\nYou will now receive:\n• Daily reminders if you forget to log\n• Weekly Sadhana reports\n• Account approval notifications\n\n<i>Hare Krishna, Hare Rama! 🌸</i>`
          );
        } else {
          await sendTelegramMessage(chatId, "⚠️ Could not link your account. Please try again from the app.");
        }
      } else {
        await sendTelegramMessage(
          chatId,
          `🕉️ <b>Welcome to SadhnaApp Bot!</b>\n\nTo link your account, please use the button inside the app.\n\nHare Krishna! 🙏`
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Telegram webhook error:", err);
    return NextResponse.json({ ok: true });
  }
}
