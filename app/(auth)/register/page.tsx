"use client";
import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface Counsellor {
  id: string;
  username: string;
  display_name: string | null;
}

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    username: "",
    password: "",
    displayName: "",
    counsellorIds: [] as string[],
    requestCounsellor: false,
  });
  const [counsellors, setCounsellors] = useState<Counsellor[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetchingCounsellors, setFetchingCounsellors] = useState(true);

  useEffect(() => {
    fetch("/api/users?role=counsellor")
      .then((r) => r.json())
      .then((data) => setCounsellors(data.counsellors || []))
      .catch(() => setCounsellors([]))
      .finally(() => setFetchingCounsellors(false));
  }, []);

  function toggleCounsellor(id: string) {
    setForm((prev) => {
      if (prev.counsellorIds.includes(id)) {
        return { ...prev, counsellorIds: prev.counsellorIds.filter((c) => c !== id) };
      }
      if (prev.counsellorIds.length >= 2) return prev; // max 2
      return { ...prev, counsellorIds: [...prev.counsellorIds, id] };
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (counsellors.length > 0 && form.counsellorIds.length === 0) {
      setError("Please select at least one counsellor.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }

      router.push("/dashboard/pending");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative orbs */}
      <div className="absolute top-20 right-10 w-80 h-80 bg-saffron-600/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 left-10 w-72 h-72 bg-lotus-600/8 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-lg animate-slide-up py-8">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-saffron-500 to-gold-500 mb-4 shadow-glow-saffron">
            <span className="text-3xl">🕉️</span>
          </div>
          <h1 className="text-4xl font-display font-bold text-white glow-text">SadhnaApp</h1>
          <p className="text-sm mt-2" style={{ color: "var(--text-secondary)" }}>
            Begin your Sadhana journey 🌸
          </p>
        </div>

        {/* Card */}
        <div className="glass-card p-8">
          <h2 className="text-xl font-semibold text-white mb-6">New Registration</h2>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                Username <span className="text-red-400">*</span>
                <span className="ml-2 text-xs opacity-60">(min 4 characters, no spaces)</span>
              </label>
              <input
                type="text"
                className="divine-input"
                placeholder="e.g. raju"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/\s/g, "") })}
                required
                minLength={4}
                maxLength={20}
                pattern="[a-z0-9_]+"
                title="Lowercase letters, numbers, underscores only"
              />
            </div>

            {/* Display Name */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                Display Name
                <span className="ml-2 text-xs opacity-60">(optional)</span>
              </label>
              <input
                type="text"
                className="divine-input"
                placeholder="e.g. Raju Prabhu"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                maxLength={50}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                Password <span className="text-red-400">*</span>
                <span className="ml-2 text-xs opacity-60">(min 4 characters)</span>
              </label>
              <input
                type="password"
                className="divine-input"
                placeholder="Choose a password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={4}
                autoComplete="new-password"
              />
            </div>

            {/* Counsellor Selection */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                Select Counsellor(s) <span className="text-red-400">*</span>
                <span className="ml-2 text-xs opacity-60">(max 2)</span>
              </label>
              {fetchingCounsellors ? (
                <div className="flex items-center gap-2 p-3 text-sm" style={{ color: "var(--text-secondary)" }}>
                  <div className="spinner" /> Loading counsellors...
                </div>
              ) : counsellors.length === 0 ? (
                <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-300 text-sm space-y-2">
                  <p className="font-medium">🛈 No counsellors registered yet</p>
                  <p className="text-xs opacity-80">
                    If you are the first user (Admin), you can register without a counsellor.
                    Your account will need to be manually approved via Supabase SQL.
                    After setup, an Admin can mark you as approved and counsellor-enabled.
                  </p>
                </div>
              ) : (
                <div className="grid gap-2">
                  {counsellors.map((c) => {
                    const selected = form.counsellorIds.includes(c.id);
                    const disabled = !selected && form.counsellorIds.length >= 2;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCounsellor(c.id)}
                        disabled={disabled}
                        className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left ${
                          selected
                            ? "bg-saffron-600/20 border-saffron-500/50 text-saffron-300"
                            : disabled
                            ? "opacity-40 cursor-not-allowed bg-white/3 border-white/8"
                            : "bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/20 text-white/80"
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            selected ? "border-saffron-400 bg-saffron-400" : "border-white/30"
                          }`}
                        >
                          {selected && <span className="text-white text-xs">✓</span>}
                        </div>
                        <div>
                          <div className="font-medium text-sm">{c.display_name || c.username}</div>
                          <div className="text-xs opacity-60">@{c.username}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {form.counsellorIds.length > 0 && (
                <p className="mt-2 text-xs text-saffron-400">
                  ✓ {form.counsellorIds.length} counsellor{form.counsellorIds.length > 1 ? "s" : ""} selected
                </p>
              )}
            </div>

            {/* Counsellor request */}
            <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl bg-white/3 border border-white/8 hover:bg-white/5 transition-all">
              <input
                type="checkbox"
                checked={form.requestCounsellor}
                onChange={(e) => setForm({ ...form, requestCounsellor: e.target.checked })}
                className="mt-0.5 accent-saffron-500"
              />
              <div>
                <div className="text-sm font-medium text-white/80">I also guide other devotees</div>
                <div className="text-xs mt-0.5 opacity-55">Request Counsellor access (Admin will approve)</div>
              </div>
            </label>

            <button
              type="submit"
              className="btn-saffron w-full flex items-center justify-center gap-2"
              disabled={loading}
            >
              {loading ? (
                <><div className="spinner" /> Registering...</>
              ) : (
                "Register 🙏"
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: "var(--text-secondary)" }}>
            Already registered?{" "}
            <Link href="/login" className="text-saffron-400 hover:text-saffron-300 font-medium transition-colors">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
