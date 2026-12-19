"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface BotStatus {
  configured: boolean;
  tokenSet: boolean;
  adminChatIdSet: boolean;
  appUrl: string;
  bot?: { name?: string; username?: string; error?: string };
  webhook?: { url?: string; pendingUpdates?: number; lastError?: string; isSet?: boolean; error?: string };
}

interface User {
  id: string;
  username: string;
  display_name: string | null;
  telegram_chat_id: number | null;
  account_approved: boolean;
}

const adminTabs = [
  { href: "/admin", label: "Overview", icon: "📊" },
  { href: "/admin/users", label: "Users", icon: "👥" },
  { href: "/admin/monitor", label: "Live Monitor", icon: "👁️" },
  { href: "/admin/options", label: "Dropdowns", icon: "⚙️" },
  { href: "/admin/telegram", label: "Telegram", icon: "📱" },
];

type ToastType = "success" | "error" | "info";

export default function AdminTelegramPage() {
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [toast, setToast] = useState<{ msg: string; type: ToastType } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [reportDays, setReportDays] = useState("7");
  const [log, setLog] = useState<Array<{ time: string; msg: string; type: ToastType }>>([]);
  const [webhookUrl, setWebhookUrl] = useState("");

  const showToast = (msg: string, type: ToastType = "info") => {
    setToast({ msg, type });
    setLog((prev) => [{ time: new Date().toLocaleTimeString(), msg, type }, ...prev.slice(0, 19)]);
    setTimeout(() => setToast(null), 5000);
  };

  const fetchStatus = useCallback(async () => {
    setStatusLoading(true);
    const res = await fetch("/api/telegram/status");
    const data = await res.json();
    setStatus(data);
    if (data.appUrl) {
      setWebhookUrl(`${data.appUrl}/api/telegram/connect`);
    }
    setStatusLoading(false);
  }, []);

  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/users");
    const data = await res.json();
    setUsers(
      (data.users || []).filter((u: User & { is_admin: boolean }) => !u.is_admin)
    );
  }, []);

  useEffect(() => {
    fetchStatus();
    fetchUsers();
  }, [fetchStatus, fetchUsers]);

  async function callApi(
    url: string,
    body: Record<string, unknown>,
    loadingKey: string
  ): Promise<Record<string, unknown> | null> {
    setLoading(loadingKey);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      return data;
    } catch {
      showToast("Network error", "error");
      return null;
    } finally {
      setLoading(null);
    }
  }

  async function handleTestAdmin() {
    const data = await callApi("/api/telegram/test", { target: "admin" }, "test-admin");
    if (data?.success) showToast(`✅ ${data.message}`, "success");
    else showToast(`❌ ${data?.error || "Failed"} — ${data?.hint || ""}`, "error");
  }

  async function handleTestUser() {
    if (!selectedUserId) { showToast("Select a user first", "error"); return; }
    const data = await callApi("/api/telegram/test", { target: "user", userId: selectedUserId }, "test-user");
    if (data?.success) showToast(`✅ ${data.message}`, "success");
    else showToast(`❌ ${data?.error} — ${data?.hint || ""}`, "error");
  }

  async function handleRemindAll() {
    const data = await callApi("/api/telegram/remind", { target: "all" }, "remind-all");
    if (data?.success) {
      showToast(`✅ Reminders sent: ${data.sent} sent, ${data.skipped} already filled, ${data.failed} failed`, "success");
    } else {
      showToast(`❌ ${data?.error}`, "error");
    }
  }

  async function handleRemindUser() {
    if (!selectedUserId) { showToast("Select a user first", "error"); return; }
    const data = await callApi("/api/telegram/remind", { target: "user", userId: selectedUserId }, "remind-user");
    if (data?.success) showToast(`✅ Reminder sent to ${data.recipient}`, "success");
    else showToast(`❌ ${data?.error}`, "error");
  }

  async function handleReportAdmin() {
    if (!selectedUserId) { showToast("Select a user first", "error"); return; }
    const data = await callApi("/api/telegram/report", { target: "admin", userId: selectedUserId, days: parseInt(reportDays) }, "report-admin");
    if (data?.success) showToast(`✅ ${data.message} (${data.period})`, "success");
    else showToast(`❌ ${data?.error}`, "error");
  }

  async function handleReportUser() {
    if (!selectedUserId) { showToast("Select a user first", "error"); return; }
    const data = await callApi("/api/telegram/report", { target: "user", userId: selectedUserId, days: parseInt(reportDays) }, "report-user");
    if (data?.success) showToast(`✅ ${data.message}`, "success");
    else showToast(`❌ ${data?.error} — ${data?.hint || ""}`, "error");
  }

  async function handleReportAll() {
    const data = await callApi("/api/telegram/report", { target: "all", days: parseInt(reportDays) }, "report-all");
    if (data?.success) showToast(`✅ ${data.totalReportsSent} reports sent for ${data.userCount} users (${data.period})`, "success");
    else showToast(`❌ ${data?.error}`, "error");
  }

  async function handleRegisterWebhook() {
    const data = await callApi("/api/telegram/webhook", { url: webhookUrl }, "webhook");
    if (data?.success) {
      showToast(`✅ Webhook registered: ${data.webhookUrl}`, "success");
      fetchStatus();
    } else {
      showToast(`❌ ${data?.error}`, "error");
    }
  }

  const telegramLinkedCount = users.filter((u) => u.telegram_chat_id).length;

  return (
    <div className="min-h-screen">
      <Navbar username="admin" displayName="Admin" isAdmin={true} isCounsellor={false} />

      {/* Toast */}
      {toast && (
        <div className={`fixed top-20 right-4 z-50 glass-card px-4 py-3 text-sm font-medium max-w-sm animate-slide-up ${
          toast.type === "success" ? "bg-green-600/20 border-green-500/40 text-green-300"
          : toast.type === "error" ? "bg-red-600/20 border-red-500/40 text-red-300"
          : "bg-saffron-600/20 border-saffron-500/40 text-white"
        }`}>
          {toast.msg}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6 animate-fade-in">
        {/* Admin tabs */}
        <div className="flex gap-1 mb-2 overflow-x-auto pb-2">
          {adminTabs.map((t) => (
            <Link key={t.href} href={t.href}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                t.href === "/admin/telegram"
                  ? "bg-saffron-600/20 border border-saffron-500/40 text-saffron-400"
                  : "bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/8"
              }`}
            >
              {t.icon} {t.label}
            </Link>
          ))}
        </div>

        <div>
          <h1 className="text-2xl font-display font-bold text-white">📱 Telegram Integration</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Configure, test, and send Telegram messages from here
          </p>
        </div>

        {/* ── Bot Status ──────────────────────────────────────────────── */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">🤖 Bot Status</h2>
            <button onClick={fetchStatus} className="btn-ghost text-xs px-3 py-1.5">🔄 Refresh</button>
          </div>

          {statusLoading ? (
            <div className="flex items-center gap-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              <div className="spinner" /> Checking...
            </div>
          ) : status ? (
            <div className="grid sm:grid-cols-2 gap-3">
              {/* Token */}
              <StatusRow
                label="Bot Token"
                ok={status.tokenSet && !!status.bot?.name}
                good={`✅ ${status.bot?.name} (@${status.bot?.username})`}
                bad={status.bot?.error || "TELEGRAM_BOT_TOKEN missing or invalid"}
                hint={!status.tokenSet ? "Add TELEGRAM_BOT_TOKEN to .env.local" : undefined}
              />
              {/* Admin Chat ID */}
              <StatusRow
                label="Admin Chat ID"
                ok={status.adminChatIdSet}
                good="✅ Configured"
                bad="❌ TELEGRAM_ADMIN_CHAT_ID not set"
                hint="Message @userinfobot on Telegram to get your chat ID"
              />
              {/* Webhook */}
              <StatusRow
                label="Webhook"
                ok={!!status.webhook?.isSet}
                good={`✅ ${status.webhook?.url}`}
                bad={status.webhook?.url === "(not set)" ? "Not registered yet" : (status.webhook?.error || "Not set")}
                hint="Register below (requires HTTPS — deploy to Vercel first)"
              />
              {/* App URL */}
              <StatusRow
                label="App URL"
                ok={!!status.appUrl && status.appUrl !== "http://localhost:3000"}
                good={`✅ ${status.appUrl}`}
                bad={`⚠️ ${status.appUrl} (localhost won't work for webhooks)`}
                hint="Set NEXT_PUBLIC_APP_URL to your Vercel URL after deployment"
              />
            </div>
          ) : null}

          {/* Telegram linked users count */}
          <div className="mt-4 p-3 rounded-xl bg-white/3 border border-white/8 flex items-center justify-between">
            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Users with Telegram linked
            </span>
            <span className="text-sm font-semibold text-saffron-400">
              {telegramLinkedCount} / {users.length}
            </span>
          </div>

          {/* Webhook Registration */}
          {status && !status.webhook?.isSet && (
            <div className="mt-4 p-4 rounded-xl bg-blue-500/8 border border-blue-500/20">
              <p className="text-sm font-medium text-blue-300 mb-3">📌 Register Webhook</p>
              <p className="text-xs mb-3" style={{ color: "var(--text-secondary)" }}>
                Required for receiving Telegram messages (linking accounts). Must be HTTPS.
                Deploy to Vercel first, then register here.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="divine-input text-sm flex-1"
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://your-app.vercel.app/api/telegram/connect"
                />
                <button
                  onClick={handleRegisterWebhook}
                  disabled={loading === "webhook"}
                  className="btn-saffron text-sm px-4 flex items-center gap-1 flex-shrink-0"
                >
                  {loading === "webhook" ? <div className="spinner w-4 h-4" /> : "Register"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── User Selector (shared by all test actions) ───────────────── */}
        <div className="glass-card p-6">
          <h2 className="font-semibold text-white mb-4">🎯 Target User</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs mb-1 block" style={{ color: "var(--text-secondary)" }}>
                Select User for Single-User Actions
              </label>
              <select
                className="divine-select text-sm"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">— Choose a user —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.display_name || u.username} (@{u.username})
                    {u.telegram_chat_id ? " 📱" : " (no TG)"}
                    {!u.account_approved ? " ⏳" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs mb-1 block" style={{ color: "var(--text-secondary)" }}>
                Report Period (days)
              </label>
              <select
                className="divine-select text-sm"
                value={reportDays}
                onChange={(e) => setReportDays(e.target.value)}
              >
                <option value="1">1 day (quick test)</option>
                <option value="2">2 days</option>
                <option value="3">3 days</option>
                <option value="7">7 days (weekly)</option>
                <option value="14">14 days</option>
                <option value="30">30 days</option>
              </select>
            </div>
          </div>
        </div>

        {/* ── Test Message ─────────────────────────────────────────────── */}
        <div className="glass-card p-6">
          <h2 className="font-semibold text-white mb-1">🧪 Test Message</h2>
          <p className="text-xs mb-4" style={{ color: "var(--text-secondary)" }}>
            Sends a simple "bot is working" message to verify the connection.
          </p>
          <div className="flex flex-wrap gap-3">
            <ActionButton
              label="Send to Admin (me)"
              icon="👤"
              loadingKey="test-admin"
              currentLoading={loading}
              onClick={handleTestAdmin}
              color="blue"
              desc="Sends to your TELEGRAM_ADMIN_CHAT_ID"
            />
            <ActionButton
              label="Send to Selected User"
              icon="👥"
              loadingKey="test-user"
              currentLoading={loading}
              onClick={handleTestUser}
              color="blue"
              desc="User must have Telegram linked"
              disabled={!selectedUserId}
            />
          </div>
        </div>

        {/* ── Reminders ────────────────────────────────────────────────── */}
        <div className="glass-card p-6">
          <h2 className="font-semibold text-white mb-1">🔔 Daily Reminders</h2>
          <p className="text-xs mb-4" style={{ color: "var(--text-secondary)" }}>
            Sends "fill your Sadhana" reminder. Auto-runs at 9 PM IST via cron. Use buttons below to test instantly.
          </p>
          <div className="flex flex-wrap gap-3">
            <ActionButton
              label="Remind All (not filled today)"
              icon="📢"
              loadingKey="remind-all"
              currentLoading={loading}
              onClick={handleRemindAll}
              color="gold"
              desc="Skips users who already submitted today"
            />
            <ActionButton
              label="Remind Selected User"
              icon="👤"
              loadingKey="remind-user"
              currentLoading={loading}
              onClick={handleRemindUser}
              color="gold"
              desc="Force-send even if already filled"
              disabled={!selectedUserId}
            />
          </div>
        </div>

        {/* ── Reports ──────────────────────────────────────────────────── */}
        <div className="glass-card p-6">
          <h2 className="font-semibold text-white mb-1">📋 Sadhana Reports</h2>
          <p className="text-xs mb-4" style={{ color: "var(--text-secondary)" }}>
            Generates and sends the Sadhana report. Auto-runs every Sunday 8 PM IST. Use below to test instantly.
            Set "Report Period" above to 1 or 2 days for quick testing.
          </p>
          <div className="flex flex-wrap gap-3">
            <ActionButton
              label="Send User Report → My Telegram"
              icon="📊"
              loadingKey="report-admin"
              currentLoading={loading}
              onClick={handleReportAdmin}
              color="saffron"
              desc="Sends selected user's report to YOU (admin) for preview"
              disabled={!selectedUserId}
            />
            <ActionButton
              label="Send User Report → Counsellors"
              icon="🤝"
              loadingKey="report-user"
              currentLoading={loading}
              onClick={handleReportUser}
              color="saffron"
              desc="Sends to user's actual counsellors"
              disabled={!selectedUserId}
            />
            <ActionButton
              label="Send All Reports → All Counsellors"
              icon="📢"
              loadingKey="report-all"
              currentLoading={loading}
              onClick={handleReportAll}
              color="lotus"
              desc="Full weekly run for every user"
            />
          </div>
        </div>

        {/* ── Activity Log ─────────────────────────────────────────────── */}
        {log.length > 0 && (
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-semibold text-white">📝 Activity Log</h2>
              <button onClick={() => setLog([])} className="text-xs text-white/40 hover:text-white/70">
                Clear
              </button>
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {log.map((entry, i) => (
                <div key={i} className={`flex items-start gap-2 text-xs p-2 rounded-lg ${
                  entry.type === "success" ? "bg-green-500/8 text-green-300"
                  : entry.type === "error" ? "bg-red-500/8 text-red-300"
                  : "bg-white/3 text-white/70"
                }`}>
                  <span className="opacity-50 flex-shrink-0">{entry.time}</span>
                  <span>{entry.msg}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Setup Instructions ───────────────────────────────────────── */}
        <div className="glass-card p-6 border-blue-500/15 bg-blue-600/5">
          <h2 className="font-semibold text-white mb-4">📖 Quick Setup Checklist</h2>
          <div className="space-y-3 text-sm">
            {[
              {
                step: "1",
                title: "Create the Bot",
                detail: "Open Telegram → message @BotFather → /newbot → save the token",
              },
              {
                step: "2",
                title: "Add token to .env.local",
                detail: "TELEGRAM_BOT_TOKEN=7123456789:AAF-your-token",
              },
              {
                step: "3",
                title: "Get your Chat ID",
                detail: "Message @userinfobot on Telegram → copy the numeric id",
              },
              {
                step: "4",
                title: "Add Chat ID to .env.local",
                detail: "TELEGRAM_ADMIN_CHAT_ID=your-numeric-id",
              },
              {
                step: "5",
                title: "Restart the dev server",
                detail: "Ctrl+C → npm run dev",
              },
              {
                step: "6",
                title: "Test the bot",
                detail: "Click 'Send to Admin (me)' above — you should receive a message on Telegram",
              },
              {
                step: "7",
                title: "Register webhook (after Vercel deploy only)",
                detail: "Enter your Vercel URL in the webhook box above and click Register",
              },
              {
                step: "8",
                title: "Users link their Telegram",
                detail: "Users click 'Link Telegram' on their dashboard → they receive confirmation",
              },
            ].map((item) => (
              <div key={item.step} className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-saffron-600/20 border border-saffron-500/30 flex items-center justify-center text-xs font-bold text-saffron-400 flex-shrink-0">
                  {item.step}
                </div>
                <div>
                  <p className="font-medium text-white">{item.title}</p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// ─── Helper components ───────────────────────────────────────────────────────

function StatusRow({
  label,
  ok,
  good,
  bad,
  hint,
}: {
  label: string;
  ok: boolean;
  good: string;
  bad: string;
  hint?: string;
}) {
  return (
    <div className={`p-3 rounded-xl border text-sm ${
      ok ? "bg-green-500/8 border-green-500/20" : "bg-red-500/8 border-red-500/20"
    }`}>
      <p className="text-xs font-medium mb-1" style={{ color: "var(--text-secondary)" }}>
        {label}
      </p>
      <p className={ok ? "text-green-300" : "text-red-300"}>{ok ? good : bad}</p>
      {!ok && hint && (
        <p className="text-xs mt-1 opacity-60">{hint}</p>
      )}
    </div>
  );
}

function ActionButton({
  label,
  icon,
  loadingKey,
  currentLoading,
  onClick,
  color,
  desc,
  disabled,
}: {
  label: string;
  icon: string;
  loadingKey: string;
  currentLoading: string | null;
  onClick: () => void;
  color: "blue" | "gold" | "saffron" | "lotus";
  desc: string;
  disabled?: boolean;
}) {
  const isLoading = currentLoading === loadingKey;
  const colorMap = {
    blue: "bg-blue-500/15 border-blue-500/30 text-blue-300 hover:bg-blue-500/25",
    gold: "bg-gold-500/15 border-gold-500/30 text-gold-300 hover:bg-gold-500/25",
    saffron: "bg-saffron-500/15 border-saffron-500/30 text-saffron-300 hover:bg-saffron-500/25",
    lotus: "bg-lotus-500/15 border-lotus-500/30 text-lotus-300 hover:bg-lotus-500/25",
  };

  return (
    <button
      onClick={onClick}
      disabled={isLoading || disabled}
      className={`flex flex-col items-start gap-1 px-4 py-3 rounded-xl border font-medium text-sm transition-all ${colorMap[color]} disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      <span className="flex items-center gap-1.5">
        {isLoading ? <div className="spinner w-4 h-4" /> : <span>{icon}</span>}
        {label}
      </span>
      <span className="text-xs opacity-60 font-normal">{desc}</span>
    </button>
  );
}
