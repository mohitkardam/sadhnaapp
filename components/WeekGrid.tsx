"use client";
import { useState, useEffect } from "react";
import { format, subDays } from "date-fns";

interface Log {
  log_date: string;
  selected_data: Record<string, string>;
}

interface WeekGridProps {
  userId?: string;
  refreshTrigger?: number;
}

export default function WeekGrid({ userId, refreshTrigger }: WeekGridProps) {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Log | null>(null);

  useEffect(() => {
    setLoading(true);
    const url = userId
      ? `/api/sadhana/history?days=7&userId=${userId}`
      : `/api/sadhana/history?days=7`;

    fetch(url)
      .then((r) => r.json())
      .then((d) => setLogs(d.logs || []))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, [userId, refreshTrigger]);

  // Build a 7-day array
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = format(subDays(new Date(), 6 - i), "yyyy-MM-dd");
    const log = logs.find((l) => l.log_date === date);
    return { date, log };
  });

  const filled = days.filter((d) => d.log).length;
  const percentage = Math.round((filled / 7) * 100);

  if (loading) {
    return (
      <div className="glass-card p-6 animate-pulse">
        <div className="h-4 bg-white/10 rounded w-32 mb-4" />
        <div className="grid grid-cols-7 gap-2">
          {Array(7).fill(0).map((_, i) => (
            <div key={i} className="h-14 bg-white/5 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="font-semibold text-white">Last 7 Days</h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-secondary)" }}>
            {filled}/7 days filled
          </p>
        </div>
        {/* Progress ring */}
        <div className="relative w-12 h-12">
          <svg viewBox="0 0 36 36" className="w-12 h-12 -rotate-90">
            <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="15.9" fill="none"
              stroke={percentage === 100 ? "#4ade80" : "#ff6b0a"}
              strokeWidth="3"
              strokeDasharray={`${percentage} ${100 - percentage}`}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold" style={{ color: percentage === 100 ? "#4ade80" : "#ff6b0a" }}>
            {percentage}%
          </span>
        </div>
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-1.5 mb-4">
        {days.map(({ date, log }) => {
          const dayName = new Date(date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 3);
          const dayNum = new Date(date + "T00:00:00").getDate();
          const isToday = date === format(new Date(), "yyyy-MM-dd");
          const isSelected = selected?.log_date === date;

          return (
            <button
              key={date}
              type="button"
              onClick={() => log && setSelected(isSelected ? null : log)}
              className={`flex flex-col items-center p-2 rounded-xl transition-all ${
                log
                  ? isSelected
                    ? "bg-saffron-600/30 border border-saffron-500/50 cursor-pointer"
                    : "bg-green-500/15 border border-green-500/30 cursor-pointer hover:bg-green-500/20"
                  : isToday
                  ? "bg-saffron-600/10 border border-saffron-500/20"
                  : "bg-white/3 border border-white/8"
              }`}
            >
              <span className="text-xs font-medium" style={{ color: isToday ? "#ff6b0a" : "rgba(245,240,255,0.5)" }}>
                {dayName}
              </span>
              <span className="text-sm font-bold mt-0.5" style={{ color: log ? "#4ade80" : isToday ? "#ff6b0a" : "rgba(245,240,255,0.4)" }}>
                {log ? "✅" : isToday ? "○" : "✕"}
              </span>
              <span className="text-xs" style={{ color: "rgba(245,240,255,0.4)" }}>{dayNum}</span>
            </button>
          );
        })}
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="mt-4 p-4 rounded-xl bg-white/3 border border-white/8 animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-semibold text-white">
              {new Date(selected.log_date + "T00:00:00").toLocaleDateString("en-IN", {
                weekday: "long", day: "numeric", month: "short",
              })}
            </h4>
            <button onClick={() => setSelected(null)} className="text-white/40 hover:text-white/70 text-xs">
              ✕ close
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(selected.selected_data).map(([key, val]) => (
              <div key={key} className="flex flex-col">
                <span className="text-xs" style={{ color: "var(--text-secondary)" }}>{key}</span>
                <span className="text-sm font-medium text-saffron-300">{val}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
