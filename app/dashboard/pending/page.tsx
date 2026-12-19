"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Assignment {
  id: string;
  counsellor_approved: boolean;
  admin_approved: boolean;
  counsellor: { username: string; display_name: string | null } | null;
}

export default function PendingPage() {
  const router = useRouter();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(30);
  const [redirecting, setRedirecting] = useState(false);

  const checkStatus = useCallback(async () => {
    try {
      // Use ?view=mentee so we always get ALL assignments (approved or not)
      const res = await fetch("/api/approve?view=mentee");
      const data = await res.json();
      const list: Assignment[] = data.assignments || [];
      setAssignments(list);

      // Check if at least one assignment has BOTH flags true
      const fullyApproved = list.some(
        (a) => a.counsellor_approved && a.admin_approved
      );

      if (fullyApproved && !redirecting) {
        setRedirecting(true);
        // The JWT in the cookie still has accountApproved=false
        // We need to do a silent re-login to refresh the cookie.
        // We call a special refresh endpoint that re-issues the token from DB state.
        const refreshRes = await fetch("/api/auth/refresh", { method: "POST" });
        if (refreshRes.ok) {
          router.push("/dashboard");
          router.refresh();
        } else {
          // Fallback: ask user to sign out and sign back in
          setRedirecting(false);
        }
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [router, redirecting]);

  useEffect(() => {
    checkStatus();
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          checkStatus();
          return 30;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [checkStatus]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* BG orbs */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-gold-600/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 right-10 w-72 h-72 bg-saffron-600/8 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md animate-slide-up">
        {/* Logo / Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-gold-500 to-saffron-500 mb-4 shadow-glow-gold">
            <span className="text-3xl animate-pulse-soft">
              {redirecting ? "🎉" : "⏳"}
            </span>
          </div>
          <h1 className="text-3xl font-display font-bold text-white">
            {redirecting ? "Approved!" : "Awaiting Approval"}
          </h1>
          <p className="text-sm mt-2" style={{ color: "var(--text-secondary)" }}>
            {redirecting
              ? "Redirecting to your dashboard... 🙏"
              : "Your registration is submitted — Hare Krishna! 🙏"}
          </p>
        </div>

        <div className="glass-card p-6 space-y-6">
          {redirecting ? (
            <div className="flex flex-col items-center gap-3 py-4">
              <div className="spinner w-8 h-8 border-saffron-500" />
              <p className="text-sm text-saffron-400 font-medium">
                Opening your Sadhana dashboard...
              </p>
            </div>
          ) : (
            <>
              <p className="text-sm text-center" style={{ color: "var(--text-secondary)" }}>
                Your account needs approval from your counsellor{" "}
                <strong className="text-white">and</strong> the Admin before you
                can log your Sadhana.
              </p>

              {/* Approval status per assignment */}
              <div className="space-y-3">
                {loading ? (
                  <div
                    className="flex items-center justify-center gap-2 py-4"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <div className="spinner" /> Checking status...
                  </div>
                ) : assignments.length === 0 ? (
                  <div
                    className="text-center text-sm py-4 space-y-2"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    <p>No assignments found.</p>
                    <p className="text-xs opacity-70">
                      This can happen if you registered without selecting a
                      counsellor. Please sign out and register again, or ask
                      the Admin to assign you a counsellor in Supabase.
                    </p>
                  </div>
                ) : (
                  assignments.map((a) => (
                    <div
                      key={a.id}
                      className="p-4 rounded-xl bg-white/3 border border-white/8 space-y-3"
                    >
                      <div className="text-sm font-medium text-white">
                        Counsellor:{" "}
                        {a.counsellor?.display_name ||
                          a.counsellor?.username ||
                          "Unknown"}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div
                          className={`text-xs flex items-center gap-1.5 p-2 rounded-lg ${
                            a.counsellor_approved
                              ? "bg-green-500/10 text-green-400"
                              : "bg-gold-500/10 text-gold-400"
                          }`}
                        >
                          {a.counsellor_approved ? "✅" : "⏳"} Counsellor
                        </div>
                        <div
                          className={`text-xs flex items-center gap-1.5 p-2 rounded-lg ${
                            a.admin_approved
                              ? "bg-green-500/10 text-green-400"
                              : "bg-gold-500/10 text-gold-400"
                          }`}
                        >
                          {a.admin_approved ? "✅" : "⏳"} Admin
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Countdown */}
              <div className="text-center">
                <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                  Auto-checking in{" "}
                  <span className="text-saffron-400 font-semibold">
                    {countdown}s
                  </span>
                </p>
                <button
                  onClick={() => {
                    checkStatus();
                    setCountdown(30);
                  }}
                  className="mt-2 text-xs text-saffron-400 hover:text-saffron-300 underline underline-offset-2"
                >
                  Check now
                </button>
              </div>

              <button
                onClick={async () => {
                  await fetch("/api/auth/login", { method: "DELETE" });
                  router.push("/login");
                }}
                className="block w-full text-center text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Sign out and use a different account
              </button>
            </>
          )}
        </div>

        <p
          className="text-center text-xs mt-6 italic"
          style={{ color: "var(--text-secondary)" }}
        >
          🕉️ Patience is the ornament of the strong. — Chanakya Niti
        </p>
      </div>
    </div>
  );
}
