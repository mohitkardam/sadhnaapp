"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface Log {
  log_date: string;
  selected_data: Record<string, string>;
}

interface UserRow {
  id: string;
  username: string;
  display_name: string | null;
  assignments: Array<{ counsellor: { username: string; display_name: string | null } | null }>;
  logs: Log[];
}

const adminTabs = [
  { href: "/admin", label: "Overview", icon: "📊" },
  { href: "/admin/users", label: "Users", icon: "👥" },
  { href: "/admin/monitor", label: "Live Monitor", icon: "👁️" },
  { href: "/admin/options", label: "Dropdowns", icon: "⚙️" },
  { href: "/admin/telegram", label: "Telegram", icon: "📱" },
];

export default function AdminMonitorPage() {
  const [userRows, setUserRows] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedDay, setSelectedDay] = useState<{ userId: string; log: Log } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const usersRes = await fetch("/api/users");
    const usersData = await usersRes.json();
    const allUsers = (usersData.users || []).filter((u: { is_admin: boolean; account_approved: boolean }) => !u.is_admin && u.account_approved);

    // Fetch logs for all users (last 7 days)
    const rows = await Promise.all(
      allUsers.map(async (u: UserRow) => {
        const logsRes = await fetch(`/api/sadhana/history?days=7&userId=${u.id}`);
        const logsData = await logsRes.json();
        return { ...u, logs: logsData.logs || [] };
      })
    );
    setUserRows(rows);
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Build date columns (last 7 days)
  const today = new Date();
  const dates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (6 - i));
    return d.toISOString().split("T")[0];
  });

  const filtered = userRows.filter((u) =>
    u.username.includes(search.toLowerCase()) ||
    (u.display_name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen">
      <Navbar username="admin" displayName="Admin" isAdmin={true} isCounsellor={false} />

      <main className="max-w-7xl mx-auto px-4 py-8 animate-fade-in">
        {/* Admin tabs */}
        <div className="flex gap-1 mb-8 overflow-x-auto pb-2">
          {adminTabs.map((t) => (
            <Link key={t.href} href={t.href}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                t.href === "/admin/monitor"
                  ? "bg-saffron-600/20 border border-saffron-500/40 text-saffron-400"
                  : "bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/8"
              }`}
            >
              {t.icon} {t.label}
            </Link>
          ))}
        </div>

        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-display font-bold text-white">👁️ Live Sadhana Monitor</h1>
            <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              Real-time view of all devotees' progress — click any cell for details
            </p>
          </div>
          <button onClick={fetchData} className="btn-ghost text-sm flex items-center gap-2">
            🔄 Refresh
          </button>
        </div>

        {/* Search */}
        <div className="mb-5">
          <input
            type="text"
            className="divine-input text-sm max-w-xs"
            placeholder="🔍 Filter by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="glass-card p-12 flex items-center justify-center gap-2" style={{ color: "var(--text-secondary)" }}>
            <div className="spinner" /> Loading activity data...
          </div>
        ) : (
          <div className="glass-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8">
                  <th className="text-left px-4 py-3 font-medium text-white/70 w-40">Devotee</th>
                  {dates.map((d) => {
                    const isToday = d === today.toISOString().split("T")[0];
                    const dayName = new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short" });
                    const dayNum = new Date(d + "T00:00:00").getDate();
                    return (
                      <th key={d} className={`text-center px-2 py-3 font-medium ${isToday ? "text-saffron-400" : "text-white/50"}`}>
                        <div className="text-xs">{dayName}</div>
                        <div className={isToday ? "text-saffron-400 font-bold" : ""}>{dayNum}</div>
                      </th>
                    );
                  })}
                  <th className="text-center px-4 py-3 font-medium text-white/70">7-Day</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user, idx) => {
                  const filledCount = dates.filter((d) => user.logs.some((l) => l.log_date === d)).length;
                  return (
                    <tr key={user.id} className={`border-b border-white/5 hover:bg-white/3 transition-colors ${idx % 2 === 0 ? "" : "bg-white/2"}`}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-white text-xs">{user.display_name || user.username}</div>
                        <div className="text-white/40 text-xs">@{user.username}</div>
                      </td>
                      {dates.map((d) => {
                        const log = user.logs.find((l) => l.log_date === d);
                        const isToday = d === today.toISOString().split("T")[0];
                        return (
                          <td key={d} className="px-2 py-3 text-center">
                            <button
                              type="button"
                              onClick={() => log && setSelectedDay({ userId: user.id, log })}
                              className={`w-8 h-8 rounded-lg flex items-center justify-center mx-auto text-sm transition-all ${
                                log
                                  ? "bg-green-500/20 hover:bg-green-500/30 cursor-pointer"
                                  : isToday
                                  ? "bg-saffron-500/10 border border-saffron-500/20"
                                  : "bg-white/3"
                              }`}
                            >
                              {log ? "✅" : isToday ? "○" : "✕"}
                            </button>
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-center">
                        <span className={`text-xs font-bold ${filledCount >= 6 ? "text-green-400" : filledCount >= 4 ? "text-gold-400" : "text-red-400"}`}>
                          {filledCount}/7
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Detail modal */}
        {selectedDay && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setSelectedDay(null)}
          >
            <div
              className="glass-card p-6 w-full max-w-sm animate-slide-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">
                  📅 {new Date(selectedDay.log.log_date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" })}
                </h3>
                <button onClick={() => setSelectedDay(null)} className="text-white/40 hover:text-white">✕</button>
              </div>
              <div className="space-y-3">
                {Object.entries(selectedDay.log.selected_data).map(([key, val]) => (
                  <div key={key} className="flex justify-between items-center p-2.5 rounded-lg bg-white/5">
                    <span className="text-xs" style={{ color: "var(--text-secondary)" }}>{key}</span>
                    <span className="text-sm font-medium text-saffron-300">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
