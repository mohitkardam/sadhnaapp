const BASE_URL = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

// ─── Core send function ──────────────────────────────────────────────────────

export async function sendTelegramMessage(
  chatId: number | string,
  text: string,
  parseMode: "HTML" | "Markdown" = "HTML"
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${BASE_URL}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: parseMode,
        disable_web_page_preview: true,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      return { ok: false, error: data.description || "Unknown Telegram error" };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Network error";
    console.error("Telegram send error:", msg);
    return { ok: false, error: msg };
  }
}

// ─── Bot validation ──────────────────────────────────────────────────────────

export async function validateBotToken(): Promise<{
  ok: boolean;
  botName?: string;
  username?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${BASE_URL}/getMe`);
    const data = await res.json();
    if (data.ok) {
      return {
        ok: true,
        botName: data.result.first_name,
        username: data.result.username,
      };
    }
    return { ok: false, error: data.description || "Invalid bot token" };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Network error" };
  }
}

// ─── Webhook registration ────────────────────────────────────────────────────

export async function setWebhook(webhookUrl: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${BASE_URL}/setWebhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: webhookUrl }),
    });
    const data = await res.json();
    return data.ok ? { ok: true } : { ok: false, error: data.description };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Network error" };
  }
}

export async function getWebhookInfo(): Promise<{
  ok: boolean;
  url?: string;
  hasCustomCertificate?: boolean;
  pendingUpdateCount?: number;
  lastError?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`${BASE_URL}/getWebhookInfo`);
    const data = await res.json();
    if (data.ok) {
      return {
        ok: true,
        url: data.result.url,
        hasCustomCertificate: data.result.has_custom_certificate,
        pendingUpdateCount: data.result.pending_update_count,
        lastError: data.result.last_error_message,
      };
    }
    return { ok: false, error: data.description };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Network error" };
  }
}

// ─── Message formatters ──────────────────────────────────────────────────────

export function formatWeeklyReport(
  username: string,
  displayName: string,
  logs: Array<{ log_date: string; selected_data: Record<string, string> }>,
  startDate: string,
  endDate: string
): string {
  const fmtDate = (d: string) =>
    new Date(d + "T00:00:00").toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
    });

  const header =
    `🕉️ <b>7-Day Sadhana Report</b>\n` +
    `👤 <b>${displayName || username}</b> (@${username})\n` +
    `📅 <b>${fmtDate(startDate)} – ${fmtDate(endDate)}</b>\n` +
    `${"━".repeat(28)}\n`;

  if (logs.length === 0) {
    return (
      header +
      `\n❌ <b>No entries this week.</b>\n` +
      `\nPlease encourage them to fill daily! 🙏\n` +
      `${"━".repeat(28)}\n` +
      `Days Filled: 0/7 | ${process.env.NEXT_PUBLIC_APP_URL}`
    );
  }

  const rows = logs
    .map((log) => {
      const d = log.selected_data;
      return (
        `\n📅 <b>${fmtDate(log.log_date)}</b>\n` +
        `  ⏰ ${d["Wake-up Time"] || "—"}  📿 ${d["Chanting Rounds"] || "—"}\n` +
        `  📖 ${d["Book Reading (Mins)"] || "—"}  🎧 ${d["Hearing / Lecture"] || "—"}\n` +
        `  😴 ${d["Day Sleep"] || "—"}  🛕 ${d["Seva / Service"] || "—"}`
      );
    })
    .join("\n");

  const pct = Math.round((logs.length / 7) * 100);
  const bar = "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));

  const footer =
    `\n\n${"━".repeat(28)}\n` +
    `✅ <b>Days Filled: ${logs.length}/7</b> (${pct}%)\n` +
    `[${bar}]\n` +
    `🙏 Hare Krishna!`;

  return header + rows + footer;
}

export function formatDailyReminder(displayName: string, appUrl: string): string {
  return (
    `🔔 <b>Hare Krishna ${displayName}!</b>\n\n` +
    `You haven't filled today's Sadhana yet. 📿\n\n` +
    `Take a moment to log your practice:\n` +
    `👉 <a href="${appUrl}/dashboard">Fill Sadhana Now</a>\n\n` +
    `<i>Every day counts! Hare Krishna 🙏</i>`
  );
}

export function formatApprovalMessage(displayName: string, appUrl: string): string {
  return (
    `🎉 <b>Hare Krishna ${displayName}!</b>\n\n` +
    `Your account has been <b>approved</b>! 🙏\n\n` +
    `You can now fill your daily Sadhana:\n` +
    `👉 <a href="${appUrl}/dashboard">Open Dashboard</a>\n\n` +
    `<i>Hare Krishna, Hare Rama! 🌸</i>`
  );
}

export function formatTestMessage(botName: string): string {
  return (
    `🕉️ <b>SadhnaApp Bot Connected!</b>\n\n` +
    `✅ Your Telegram is working correctly.\n` +
    `🤖 Bot: <b>${botName}</b>\n\n` +
    `You will receive:\n` +
    `• 🔔 Daily reminders (9 PM) if Sadhana not filled\n` +
    `• 📋 Weekly reports every Sunday\n` +
    `• ✅ Account approval notifications\n\n` +
    `🙏 Hare Krishna!`
  );
}
