"use client";
import { useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import WeekGrid from "@/components/WeekGrid";

interface Assignment {
  id: string;
  mentee_id: string;
  counsellor_approved: boolean;
  admin_approved: boolean;
  mentee: {
    id: string;
    username: string;
    display_name: string | null;
    account_approved: boolean;
  } | null;
}

interface MenteeLog {
  log_date: string;
  selected_data: Record<string, string>;
}

interface SessionUser {
  username: string;
  display_name: string | null;
  is_admin: boolean;
  is_counsellor: boolean;
}

export default function CounsellorPage() {
  const [allAssignments, setAllAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedMentee, setSelectedMentee] = useState<string | null>(null);
  const [menteeLogs, setMenteeLogs] = useState<Record<string, MenteeLog[]>>({});
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  // Fetch assignments using the counsellor-specific endpoint
  // We call /api/approve?view=counsellor to get ALL assignments where
  // this user is the counsellor, regardless of approval status.
  const fetchAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/approve?view=counsellor");
      const data = await res.json();
      setAllAssignments(data.assignments || []);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch current user info for the Navbar
  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setSessionUser(data.user || null);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchAssignments();
    fetchSession();
  }, [fetchAssignments, fetchSession]);

  // Split into pending (counsellor hasn't approved yet) and active (both approved)
  const pending = allAssignments.filter((a) => !a.counsellor_approved);
  const approved = allAssignments.filter(
    (a) => a.counsellor_approved && a.admin_approved && a.mentee?.account_approved
  );
  // Waiting for admin (counsellor approved, admin hasn't yet)
  const waitingAdmin = allAssignments.filter(
    (a) => a.counsellor_approved && !a.admin_approved
  );

  async function handleApprove(assignmentId: string, action: "approve" | "reject") {
    setActionLoading(assignmentId);
    try {
      const res = await fetch("/api/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignmentId, type: "counsellor", action }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(`❌ Error: ${data.error}`);
      } else {
        showToast(action === "approve" ? "✅ Approved!" : "✕ Rejected");
        fetchAssignments();
      }
    } finally {
      setActionLoading(null);
    }
  }

  async function fetchMenteeLogs(menteeId: string) {
    // Always re-fetch (don't cache) so data is fresh
    const res = await fetch(`/api/sadhana/history?days=7&userId=${menteeId}`);
    const data = await res.json();
    setMenteeLogs((prev) => ({ ...prev, [menteeId]: data.logs || [] }));
  }

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen">
      <Navbar
        username={sessionUser?.username || "counsellor"}
        displayName={sessionUser?.display_name || sessionUser?.username || "Counsellor"}
        isAdmin={sessionUser?.is_admin || false}
        isCounsellor={true}
        pendingCount={pending.length}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 glass-card px-4 py-3 text-sm font-medium text-white bg-saffron-600/20 border-saffron-500/40 animate-slide-up">
          {toast}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-display font-bold text-white">
            🤝 Counsellor Dashboard
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Manage your mentees and track their Sadhana progress
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-card p-4 border-gold-500/20 bg-gold-600/5">
            <p className="text-xs text-white/50 uppercase tracking-wider">Pending</p>
            <p className="text-3xl font-bold text-gold-400 mt-1">{pending.length}</p>
          </div>
          <div className="glass-card p-4 border-green-500/20 bg-green-600/5">
            <p className="text-xs text-white/50 uppercase tracking-wider">Active Mentees</p>
            <p className="text-3xl font-bold text-green-400 mt-1">{approved.length}</p>
          </div>
          <div className="glass-card p-4 border-saffron-500/20 bg-saffron-600/5">
            <p className="text-xs text-white/50 uppercase tracking-wider">Filed Today</p>
            <p className="text-3xl font-bold text-saffron-400 mt-1">
              {Object.values(menteeLogs)
                .flat()
                .filter((l) => l.log_date === today).length}
            </p>
          </div>
        </div>

        {/* Pending Approvals (counsellor hasn't approved yet) */}
        {pending.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              ⏳ Pending Your Approval
              <span className="badge-pending">{pending.length} new</span>
            </h2>
            <div className="space-y-3">
              {pending.map((a) => (
                <div
                  key={a.id}
                  className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-saffron-500 to-gold-500 flex items-center justify-center font-bold text-white text-sm">
                      {(
                        a.mentee?.display_name ||
                        a.mentee?.username ||
                        "?"
                      )[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-white">
                        {a.mentee?.display_name || a.mentee?.username}
                      </p>
                      <p
                        className="text-xs"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        @{a.mentee?.username}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="btn-success text-sm flex items-center gap-1"
                      disabled={actionLoading === a.id}
                      onClick={() => handleApprove(a.id, "approve")}
                    >
                      {actionLoading === a.id ? (
                        <div className="spinner w-4 h-4" />
                      ) : (
                        "✅"
                      )}{" "}
                      Approve
                    </button>
                    <button
                      className="btn-danger text-sm flex items-center gap-1"
                      disabled={actionLoading === a.id}
                      onClick={() => handleApprove(a.id, "reject")}
                    >
                      ✕ Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Waiting for Admin */}
        {waitingAdmin.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              🕐 Waiting for Admin Approval
              <span className="badge-pending">{waitingAdmin.length}</span>
            </h2>
            <div className="space-y-3">
              {waitingAdmin.map((a) => (
                <div
                  key={a.id}
                  className="glass-card p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-sm font-bold text-white">
                      {(
                        a.mentee?.display_name ||
                        a.mentee?.username ||
                        "?"
                      )[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">
                        {a.mentee?.display_name || a.mentee?.username}
                      </p>
                      <p
                        className="text-xs"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        You approved ✅ — waiting for Admin ⏳
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Mentees */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4">👥 My Mentees</h2>
          {loading ? (
            <div
              className="glass-card p-8 flex items-center justify-center gap-2"
              style={{ color: "var(--text-secondary)" }}
            >
              <div className="spinner" /> Loading mentees...
            </div>
          ) : approved.length === 0 ? (
            <div
              className="glass-card p-8 text-center"
              style={{ color: "var(--text-secondary)" }}
            >
              <p className="text-4xl mb-3">🌸</p>
              <p>
                {allAssignments.length === 0
                  ? "No mentees assigned yet."
                  : "No fully approved mentees yet. Pending approvals shown above."}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {approved.map((a) => {
                const menteeId = a.mentee?.id || "";
                const logs = menteeLogs[menteeId] || [];
                const todayFilled = logs.some((l) => l.log_date === today);
                const expanded = selectedMentee === menteeId;

                return (
                  <div key={a.id} className="glass-card overflow-hidden">
                    {/* Mentee row */}
                    <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-lotus-500 to-saffron-500 flex items-center justify-center font-bold text-white text-sm">
                          {(
                            a.mentee?.display_name ||
                            a.mentee?.username ||
                            "?"
                          )[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-white">
                            {a.mentee?.display_name || a.mentee?.username}
                          </p>
                          <p
                            className="text-xs"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            @{a.mentee?.username}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 flex-wrap">
                        {/* Today's status badge — only shown after logs are loaded */}
                        {menteeLogs[menteeId] !== undefined && (
                          <span
                            className={`text-xs px-2.5 py-1 rounded-full font-medium border ${
                              todayFilled
                                ? "bg-green-500/15 text-green-400 border-green-500/30"
                                : "bg-red-500/10 text-red-400 border-red-500/20"
                            }`}
                          >
                            {todayFilled ? "✅ Filled today" : "❌ Not yet today"}
                          </span>
                        )}

                        <div className="flex gap-2">
                          <button
                            className="btn-ghost text-xs px-3 py-1.5"
                            onClick={() => {
                              if (expanded) {
                                setSelectedMentee(null);
                              } else {
                                setSelectedMentee(menteeId);
                                fetchMenteeLogs(menteeId);
                              }
                            }}
                          >
                            {expanded ? "Hide" : "📊 View 7-Day"}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Expanded 7-day history */}
                    {expanded && (
                      <div className="px-5 pb-5 border-t border-white/5 pt-4">
                        <WeekGrid userId={menteeId} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
