"use client";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import SadhanaForm from "@/components/SadhanaForm";
import WeekGrid from "@/components/WeekGrid";
import { JWTPayload } from "@/lib/auth";

interface Assignment {
  counsellor_approved: boolean;
  admin_approved: boolean;
  counsellor: { id: string; username: string; display_name: string | null } | null;
}

interface DashboardClientProps {
  user: { id: string; username: string; display_name: string | null; is_counsellor: boolean; is_admin: boolean; telegram_chat_id: number | null } | null;
  assignments: Assignment[];
  pendingMentees: number;
  session: JWTPayload;
}

export default function DashboardClient({ user, assignments, pendingMentees, session }: DashboardClientProps) {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const displayName = user?.display_name || user?.username || session.username;

  function handleTelegramLink() {
    const url = `https://t.me/${process.env.NEXT_PUBLIC_BOT_USERNAME || "SadhnaAppBot"}?start=${user?.id}`;
    window.open(url, "_blank");
  }

  return (
    <div className="min-h-screen">
      <Navbar
        username={session.username}
        displayName={displayName}
        isAdmin={session.isAdmin}
        isCounsellor={session.isCounsellor || (user?.is_counsellor ?? false)}
        pendingCount={pendingMentees}
      />

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6 animate-fade-in">
        {/* Greeting */}
        <div className="glass-card p-6 bg-gradient-to-r from-saffron-600/10 to-gold-600/5 border-saffron-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-display font-bold text-white">
                🙏 Hare Krishna, {displayName}!
              </h1>
              <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
                {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
            {/* Counsellors */}
            {assignments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {assignments.map((a, i) => (
                  <div key={i} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs">
                    <span>{a.counsellor_approved && a.admin_approved ? "✅" : "⏳"}</span>
                    <span className="text-white/70">{a.counsellor?.display_name || a.counsellor?.username}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Telegram link banner */}
        {!user?.telegram_chat_id && (
          <div className="glass-card p-4 border-gold-500/30 bg-gold-600/5 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <span className="text-2xl">📱</span>
              <div>
                <p className="text-sm font-medium text-white">Link Telegram for Reminders & Reports</p>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
                  Get daily nudges and weekly summaries on Telegram — 100% free
                </p>
              </div>
            </div>
            <button
              onClick={handleTelegramLink}
              className="flex-shrink-0 text-sm font-medium px-4 py-2 rounded-lg bg-blue-500/20 border border-blue-500/40 text-blue-400 hover:bg-blue-500/30 transition-all"
            >
              🔗 Link Telegram
            </button>
          </div>
        )}

        {/* Sadhana Form */}
        <SadhanaForm onSubmitted={() => setRefreshTrigger((n) => n + 1)} />

        {/* Week Grid */}
        <WeekGrid refreshTrigger={refreshTrigger} />

        {/* Footer quote */}
        <div className="text-center py-4">
          <p className="text-xs italic" style={{ color: "var(--text-secondary)" }}>
            🕉️ "Of all the qualities one who is born of divine nature, the first is fearlessness." — Bhagavad Gita 16.1
          </p>
        </div>
      </main>
    </div>
  );
}
