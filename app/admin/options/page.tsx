"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";

interface Option {
  id: string;
  option_value: string;
  sort_order: number;
}

const adminTabs = [
  { href: "/admin", label: "Overview", icon: "📊" },
  { href: "/admin/users", label: "Users", icon: "👥" },
  { href: "/admin/monitor", label: "Live Monitor", icon: "👁️" },
  { href: "/admin/options", label: "Dropdowns", icon: "⚙️" },
  { href: "/admin/telegram", label: "Telegram", icon: "📱" },
];

const CATEGORY_ICONS: Record<string, string> = {
  "Wake-up Time": "⏰",
  "Chanting Rounds": "📿",
  "Book Reading (Mins)": "📖",
  "Hearing / Lecture": "🎧",
  "Day Sleep": "😴",
  "Seva / Service": "🛕",
};

export default function AdminOptionsPage() {
  const [grouped, setGrouped] = useState<Record<string, Option[]>>({});
  const [loading, setLoading] = useState(true);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [newOption, setNewOption] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  const fetchOptions = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/sadhana/options");
    const data = await res.json();
    setGrouped(data.options || {});
    setLoading(false);
  }, []);

  useEffect(() => { fetchOptions(); }, [fetchOptions]);

  async function addOption(category: string) {
    if (!newOption.trim()) return;
    setSaving(true);
    await fetch("/api/sadhana/options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        option_value: newOption.trim(),
        sort_order: (grouped[category]?.length || 0) + 1,
      }),
    });
    setNewOption("");
    setAddingTo(null);
    showToast("✅ Option added!");
    fetchOptions();
    setSaving(false);
  }

  async function addCategory() {
    if (!newCategory.trim() || !newOption.trim()) return;
    setSaving(true);
    await fetch("/api/sadhana/options", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: newCategory.trim(), option_value: newOption.trim(), sort_order: 1 }),
    });
    setNewCategory("");
    setNewOption("");
    showToast("✅ Category + option added!");
    fetchOptions();
    setSaving(false);
  }

  async function deleteOption(id: string) {
    if (!confirm("Delete this option?")) return;
    await fetch("/api/sadhana/options", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    showToast("🗑️ Option deleted");
    fetchOptions();
  }

  const categories = Object.keys(grouped);

  return (
    <div className="min-h-screen">
      <Navbar username="admin" displayName="Admin" isAdmin={true} isCounsellor={false} />

      {toast && (
        <div className="fixed top-20 right-4 z-50 glass-card px-4 py-3 text-sm font-medium text-white bg-saffron-600/20 border-saffron-500/40 animate-slide-up">
          {toast}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 py-8 animate-fade-in">
        {/* Admin tabs */}
        <div className="flex gap-1 mb-8 overflow-x-auto pb-2">
          {adminTabs.map((t) => (
            <Link key={t.href} href={t.href}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                t.href === "/admin/options"
                  ? "bg-saffron-600/20 border border-saffron-500/40 text-saffron-400"
                  : "bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/8"
              }`}
            >
              {t.icon} {t.label}
            </Link>
          ))}
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-display font-bold text-white">⚙️ Dropdown Manager</h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>
            Add, edit, or remove Sadhana activity categories and options — no code changes needed
          </p>
        </div>

        {loading ? (
          <div className="glass-card p-12 flex items-center justify-center gap-2" style={{ color: "var(--text-secondary)" }}>
            <div className="spinner" /> Loading options...
          </div>
        ) : (
          <div className="space-y-6">
            {categories.map((category) => (
              <div key={category} className="glass-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <span>{CATEGORY_ICONS[category] || "🌸"}</span>
                    {category}
                    <span className="text-xs text-white/40 font-normal">({grouped[category].length} options)</span>
                  </h3>
                  <button
                    onClick={() => setAddingTo(addingTo === category ? null : category)}
                    className="text-xs btn-ghost px-3 py-1.5 flex items-center gap-1"
                  >
                    + Add Option
                  </button>
                </div>

                {/* Options list */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {grouped[category].map((opt) => (
                    <div
                      key={opt.id}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white/80 group"
                    >
                      {opt.option_value}
                      <button
                        onClick={() => deleteOption(opt.id)}
                        className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 transition-opacity text-xs ml-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add option form */}
                {addingTo === category && (
                  <div className="flex gap-2 mt-3 animate-fade-in">
                    <input
                      type="text"
                      className="divine-input text-sm flex-1"
                      placeholder="New option value..."
                      value={newOption}
                      onChange={(e) => setNewOption(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && addOption(category)}
                      autoFocus
                    />
                    <button
                      onClick={() => addOption(category)}
                      disabled={saving || !newOption.trim()}
                      className="btn-saffron text-sm px-4"
                    >
                      {saving ? <div className="spinner w-4 h-4" /> : "Add"}
                    </button>
                    <button onClick={() => { setAddingTo(null); setNewOption(""); }} className="btn-ghost text-sm px-3">
                      ✕
                    </button>
                  </div>
                )}
              </div>
            ))}

            {/* Add new category */}
            <div className="glass-card p-6 border-dashed border-saffron-500/20">
              <h3 className="font-semibold text-white mb-4">➕ Add New Category</h3>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs mb-1 block" style={{ color: "var(--text-secondary)" }}>Category Name</label>
                  <input
                    type="text"
                    className="divine-input text-sm"
                    placeholder="e.g. Deity Worship"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs mb-1 block" style={{ color: "var(--text-secondary)" }}>First Option</label>
                  <input
                    type="text"
                    className="divine-input text-sm"
                    placeholder="e.g. Full worship"
                    value={newOption}
                    onChange={(e) => setNewOption(e.target.value)}
                  />
                </div>
              </div>
              <button
                onClick={addCategory}
                disabled={saving || !newCategory.trim() || !newOption.trim()}
                className="btn-saffron mt-3 text-sm flex items-center gap-2"
              >
                {saving ? <><div className="spinner w-4 h-4" /> Saving...</> : "✅ Add Category & Option"}
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
