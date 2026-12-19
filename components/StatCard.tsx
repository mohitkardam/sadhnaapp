interface StatCardProps {
  icon: string;
  label: string;
  value: string | number;
  sub?: string;
  color?: "saffron" | "gold" | "lotus" | "green";
}

const colorMap = {
  saffron: { bg: "from-saffron-600/15 to-saffron-700/5", border: "border-saffron-500/20", text: "text-saffron-400", glow: "stat-glow-saffron" },
  gold:    { bg: "from-gold-600/15 to-gold-700/5",     border: "border-gold-500/20",     text: "text-gold-400",    glow: "stat-glow-gold" },
  lotus:   { bg: "from-lotus-600/15 to-lotus-700/5",   border: "border-lotus-500/20",    text: "text-lotus-400",   glow: "stat-glow-lotus" },
  green:   { bg: "from-green-600/15 to-green-700/5",   border: "border-green-500/20",    text: "text-green-400",   glow: "stat-glow-green" },
};

export default function StatCard({ icon, label, value, sub, color = "saffron" }: StatCardProps) {
  const c = colorMap[color];
  return (
    <div className={`glass-card p-5 bg-gradient-to-br ${c.bg} border ${c.border} ${c.glow}`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--text-secondary)" }}>
            {label}
          </p>
          <p className={`text-3xl font-bold mt-2 ${c.text}`}>{value}</p>
          {sub && (
            <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>{sub}</p>
          )}
        </div>
        <span className="text-3xl opacity-80">{icon}</span>
      </div>
    </div>
  );
}
