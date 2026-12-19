"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface Assignment {
  id: string;
  counsellor_approved: boolean;
  admin_approved: boolean;
  counsellor: { username: string; display_name: string | null } | null;
}

interface User {
  id: string;
  username: string;
  display_name: string | null;
  is_counsellor: boolean;
  is_admin: boolean;
  account_approved: boolean;
  counsellor_requested: boolean;
  telegram_chat_id: number | null;
  created_at: string;
  assignments: Assignment[];
}

const adminTabs = [
  { href: "/admin", label: "Overview", icon: "📊" },
  { href: "/admin/users", label: "Users", icon: "👥" },
  { href: "/admin/monitor", label: "Live Monitor", icon: "👁️" },
  { href: "/admin/options", label: "Dropdowns", icon: "⚙️" },
  { href: "/admin/telegram", label: "Telegram", icon: "📱" },
];

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "counsellors">("all");
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/users");
    const data = await res.json();
    setUsers(data.users || []);
    setLoading(false);
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  async function approveUser(assignmentId: string, type: "counsellor" | "admin", action: "approve" | "reject") {
    setActionLoading(assignmentId);
    await fetch("/api/approve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId, type, action }),
    });
    showToast(action === "approve" ? "✅ Approved!" : "✕ Rejected");
    fetchUsers();
    setActionLoading(null);
  }

  async function toggleCounsellor(userId: string, current: boolean) {
    setActionLoading(userId);
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, updates: { is_counsellor: !current } }),
    });
    showToast(!current ? "✅ Counsellor role granted" : "Counsellor role removed");
    fetchUsers();
    setActionLoading(null);
  }

  const filtered = users.filter((u) => {
    if (u.is_admin) return false;
    const matchSearch = u.username.includes(search.toLowerCase()) ||
      (u.display_name || "").toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (filter === "pending") return !u.account_approved;
    if (filter === "approved") return u.account_approved;
    if (filter === "counsellors") return u.is_counsellor;
    return true;
  });

  return (
    <div className="min-h-screen">
      <Navbar username="admin" displayName="Admin" isAdmin={true} isCounsellor={false} />

      {toast && (
        <div className="fixed top-20 right-4 z-50 glass-card px-4 py-3 text-sm font-medium text-white bg-saffron-600/20 border-saffron-500/40 animate-slide-up">
          {toast}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 py-8 animate-fade-in">
        {/* Admin tabs */}
        <div className="flex gap-1 mb-8 overflow-x-auto pb-2">
          {adminTabs.map((t) => (
            <Link key={t.href} href={t.href}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                t.href === "/admin/users"
                  ? "bg-saffron-600/20 border border-saffron-500/40 text-saffron-400"
                  : "bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/8"
              }`}
            >
              {t.icon} {t.label}
            </Link>
          ))}
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold text-white">👥 User Management</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Approve registrations, toggle counsellor status, manage the hierarchy
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-6">
          <input
            type="text"
            className="divine-input w-auto flex-1 min-w-48 text-sm"
            placeholder="🔍 Search username or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {(["all", "pending", "approved", "counsellors"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all capitalize ${
                filter === f
                  ? "bg-saffron-600/20 text-saffron-400 border border-saffron-500/40"
                  : "bg-white/5 text-white/60 border border-white/10 hover:bg-white/8"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="glass-card p-12 flex items-center justify-center gap-2" style={{ color: "var(--text-secondary)" }}>
            <div className="spinner" /> Loading users...
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-card p-12 text-center" style={{ color: "var(--text-secondary)" }}>
            No users found
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((user) => (
              <div key={user.id} className="glass-card p-5">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  {/* User info */}
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-saffron-500 to-gold-500 flex items-center justify-center font-bold text-white text-sm flex-shrink-0">
                      {(user.display_name || user.username)[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-white">{user.display_name || user.username}</span>
                        <span className="text-xs text-white/50">@{user.username}</span>
                        {user.is_counsellor && <span className="badge-approved text-xs">Counsellor</span>}
                        {user.counsellor_requested && !user.is_counsellor && <span className="badge-pending text-xs">C. Requested</span>}
                        {!user.account_approved && <span className="badge-pending text-xs">Pending</span>}
                        {user.telegram_chat_id && <span className="text-xs text-blue-400">📱 TG</span>}
                      </div>
                      <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                        Registered: {new Date(user.created_at).toLocaleDateString("en-IN")}
                      </p>

                      {/* Assignments */}
                      {user.assignments.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {user.assignments.map((a) => (
                            <div key={a.id} className="text-xs flex items-center gap-1 px-2 py-1 rounded-lg bg-white/5 border border-white/8">
                              <span>→ {a.counsellor?.display_name || a.counsellor?.username}</span>
                              <span>{a.counsellor_approved ? "✅" : "⏳"}C</span>
                              <span>{a.admin_approved ? "✅" : "⏳"}A</span>
                              {(!a.counsellor_approved || !a.admin_approved) && (
                                <>
                                  {!a.admin_approved && (
                                    <button
                                      onClick={() => approveUser(a.id, "admin", "approve")}
                                      disabled={actionLoading === a.id}
                                      className="text-green-400 hover:text-green-300 font-semibold ml-1"
                                    >
                                      {actionLoading === a.id ? "…" : "[Approve]"}
                                    </button>
                                  )}
                                  <button
                                    onClick={() => approveUser(a.id, "admin", "reject")}
                                    disabled={actionLoading === a.id}
                                    className="text-red-400 hover:text-red-300 font-semibold"
                                  >
                                    [Reject]
                                  </button>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => toggleCounsellor(user.id, user.is_counsellor)}
                      disabled={actionLoading === user.id}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-all font-medium ${
                        user.is_counsellor
                          ? "bg-green-500/15 text-green-400 border-green-500/30 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30"
                          : "bg-white/5 text-white/60 border-white/10 hover:bg-saffron-500/10 hover:text-saffron-400 hover:border-saffron-500/30"
                      }`}
                    >
                      {actionLoading === user.id ? "…" : user.is_counsellor ? "🤝 Counsellor ON" : "+ Make Counsellor"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
