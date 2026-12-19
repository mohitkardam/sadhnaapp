"use client";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import StatCard from "@/components/StatCard";
import { JWTPayload } from "@/lib/auth";

interface Stats {
  totalUsers: number;
  activeCounsellors: number;
  todaySubmissions: number;
  totalApproved: number;
  pendingApprovals: number;
}

export default function AdminOverviewClient({ stats, session }: { stats: Stats; session: JWTPayload }) {
  const submissionRate = stats.totalApproved > 0
    ? Math.round((stats.todaySubmissions / stats.totalApproved) * 100)
    : 0;

  const adminTabs = [
    { href: "/admin", label: "Overview", icon: "📊" },
    { href: "/admin/users", label: "Users", icon: "👥" },
    { href: "/admin/monitor", label: "Live Monitor", icon: "👁️" },
    { href: "/admin/options", label: "Dropdowns", icon: "⚙️" },
    { href: "/admin/telegram", label: "Telegram", icon: "📱" },
  ];

  return (
    <div className="min-h-screen">
      <Navbar
        username={session.username}
        displayName={session.displayName}
        isAdmin={true}
        isCounsellor={session.isCounsellor}
      />

      <main className="max-w-6xl mx-auto px-4 py-8 animate-fade-in">
        {/* Admin nav tabs */}
        <div className="flex gap-1 mb-8 overflow-x-auto pb-2">
          {adminTabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/8"
            >
              {t.icon} {t.label}
            </Link>
          ))}
        </div>

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-white">
            ⚙️ Admin Dashboard
          </h1>
          <p className="text-sm mt-2" style={{ color: "var(--text-secondary)" }}>
            {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })} — Full system overview
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon="👥"
            label="Total Users"
            value={stats.totalUsers}
            sub="Registered devotees"
            color="saffron"
          />
          <StatCard
            icon="🤝"
            label="Counsellors"
            value={stats.activeCounsellors}
            sub="Active mentors"
            color="lotus"
          />
          <StatCard
            icon="📿"
            label="Today's Submissions"
            value={`${stats.todaySubmissions}/${stats.totalApproved}`}
            sub={`${submissionRate}% completion`}
            color="green"
          />
          <StatCard
            icon="⏳"
            label="Pending Approvals"
            value={stats.pendingApprovals}
            sub="Awaiting review"
            color="gold"
          />
        </div>

        {/* Quick action cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <Link
            href="/admin/users"
            className="glass-card p-6 hover:bg-white/8 transition-all group border-saffron-500/10 hover:border-saffron-500/25"
          >
            <div className="text-3xl mb-3">👥</div>
            <h3 className="font-semibold text-white group-hover:text-saffron-400 transition-colors">
              User Management
            </h3>
            <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              Approve registrations, toggle counsellor roles, manage accounts
            </p>
            {stats.pendingApprovals > 0 && (
              <span className="mt-3 inline-block badge-pending">
                {stats.pendingApprovals} pending
              </span>
            )}
          </Link>

          <Link
            href="/admin/monitor"
            className="glass-card p-6 hover:bg-white/8 transition-all group border-green-500/10 hover:border-green-500/25"
          >
            <div className="text-3xl mb-3">👁️</div>
            <h3 className="font-semibold text-white group-hover:text-green-400 transition-colors">
              Live Monitor
            </h3>
            <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              View all users' Sadhana activity in real time, filter by counsellor
            </p>
            <span className="mt-3 inline-block text-xs text-green-400">
              {stats.todaySubmissions} logged today
            </span>
          </Link>

          <Link
            href="/admin/options"
            className="glass-card p-6 hover:bg-white/8 transition-all group border-lotus-500/10 hover:border-lotus-500/25"
          >
            <div className="text-3xl mb-3">⚙️</div>
            <h3 className="font-semibold text-white group-hover:text-lotus-400 transition-colors">
              Dropdown Manager
            </h3>
            <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              Add or edit Sadhana activity categories and options
            </p>
          </Link>

          <Link
            href="/admin/telegram"
            className="glass-card p-6 hover:bg-white/8 transition-all group border-blue-500/10 hover:border-blue-500/25"
          >
            <div className="text-3xl mb-3">📱</div>
            <h3 className="font-semibold text-white group-hover:text-blue-400 transition-colors">
              Telegram
            </h3>
            <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
              Configure bot, test messages, send reminders & reports instantly
            </p>
          </Link>
        </div>
      </main>
    </div>
  );
}
