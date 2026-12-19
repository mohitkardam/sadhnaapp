"use client";
import { useState, useEffect, FormEvent } from "react";
import { format, subDays } from "date-fns";

interface SadhanaFormProps {
  onSubmitted?: () => void;
}

type OptionsMap = Record<string, Array<{ id: string; option_value: string; sort_order: number }>>;

const CATEGORY_ICONS: Record<string, string> = {
  "Wake-up Time": "⏰",
  "Chanting Rounds": "📿",
  "Book Reading (Mins)": "📖",
  "Hearing / Lecture": "🎧",
  "Day Sleep": "😴",
  "Seva / Service": "🛕",
};

export default function SadhanaForm({ onSubmitted }: SadhanaFormProps) {
  const today = format(new Date(), "yyyy-MM-dd");
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  const [options, setOptions] = useState<OptionsMap>({});
  const [selectedDate, setSelectedDate] = useState(today);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [existingLog, setExistingLog] = useState<Record<string, string> | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    fetch("/api/sadhana/options")
      .then((r) => r.json())
      .then((d) => setOptions(d.options || {}))
      .catch(() => setOptions({}))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    // Check if log exists for selected date
    setExistingLog(null);
    setEditing(false);
    setSelections({});

    fetch(`/api/sadhana/history?days=3`)
      .then((r) => r.json())
      .then((d) => {
        const log = (d.logs || []).find((l: { log_date: string; selected_data: Record<string, string> }) => l.log_date === selectedDate);
        if (log) {
          setExistingLog(log.selected_data);
          setSelections(log.selected_data);
        }
      });
  }, [selectedDate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const categories = Object.keys(options);
    const missing = categories.filter((c) => !selections[c]);
    if (missing.length > 0) {
      setError(`Please fill all fields: ${missing.join(", ")}`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/sadhana/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ log_date: selectedDate, selected_data: selections }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error); return; }
      setSubmitted(true);
      setExistingLog(selections);
      setEditing(false);
      onSubmitted?.();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const isReadOnly = !!existingLog && !editing;
  const categories = Object.keys(options);

  if (loading) {
    return (
      <div className="glass-card p-8 flex items-center justify-center gap-3">
        <div className="spinner" />
        <span style={{ color: "var(--text-secondary)" }}>Loading form...</span>
      </div>
    );
  }

  return (
    <div className="glass-card p-6 md:p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white">
            {isReadOnly ? "✅ Sadhana Logged" : "Today's Sadhana"}
          </h2>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            {isReadOnly ? "Entry submitted — Hare Krishna! 🙏" : "Select all options below, no typing needed 🌸"}
          </p>
        </div>
        {/* Date selector */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate(today)}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
              selectedDate === today
                ? "bg-saffron-600/20 text-saffron-400 border border-saffron-500/40"
                : "bg-white/5 text-white/60 border border-white/10 hover:bg-white/8"
            }`}
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(yesterday)}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-all ${
              selectedDate === yesterday
                ? "bg-saffron-600/20 text-saffron-400 border border-saffron-500/40"
                : "bg-white/5 text-white/60 border border-white/10 hover:bg-white/8"
            }`}
          >
            Yesterday
          </button>
        </div>
      </div>

      {/* Date display */}
      <div className="mb-6 p-3 rounded-xl bg-white/3 border border-white/8 flex items-center gap-2">
        <span>📅</span>
        <span className="text-sm font-medium text-white">
          {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", {
            weekday: "long", year: "numeric", month: "long", day: "numeric",
          })}
        </span>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      {submitted && !editing && (
        <div className="mb-4 p-3 rounded-lg bg-green-500/10 border border-green-500/30 text-green-400 text-sm flex items-center gap-2">
          🎉 Sadhana logged successfully! Hare Krishna 🙏
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          {categories.map((category) => (
            <div key={category}>
              <label className="flex items-center gap-2 text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>
                <span>{CATEGORY_ICONS[category] || "🌸"}</span>
                {category}
              </label>
              {isReadOnly ? (
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white/80 flex items-center gap-2">
                  <span className="text-saffron-400">✓</span>
                  {selections[category] || "—"}
                </div>
              ) : (
                <select
                  className="divine-select text-sm"
                  value={selections[category] || ""}
                  onChange={(e) => setSelections({ ...selections, [category]: e.target.value })}
                  required
                >
                  <option value="">— Select —</option>
                  {(options[category] || []).map((opt) => (
                    <option key={opt.id} value={opt.option_value}>
                      {opt.option_value}
                    </option>
                  ))}
                </select>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          {isReadOnly ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="btn-ghost flex items-center gap-2 text-sm"
            >
              ✏️ Edit Entry
            </button>
          ) : (
            <>
              <button
                type="submit"
                className="btn-saffron flex-1 flex items-center justify-center gap-2"
                disabled={submitting}
              >
                {submitting ? (
                  <><div className="spinner" /> Saving...</>
                ) : (
                  `✅ ${existingLog ? "Update" : "Submit"} Today's Sadhana`
                )}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={() => { setEditing(false); setSelections(existingLog || {}); }}
                  className="btn-ghost text-sm"
                >
                  Cancel
                </button>
              )}
            </>
          )}
        </div>
      </form>
    </div>
  );
}
