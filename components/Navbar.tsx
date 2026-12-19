"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

interface NavbarProps {
  username: string;
  displayName: string;
  isAdmin: boolean;
  isCounsellor: boolean;
  pendingCount?: number;
}

export default function Navbar({ username, displayName, isAdmin, isCounsellor, pendingCount = 0 }: NavbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/login", { method: "DELETE" });
    router.push("/login");
    router.refresh();
  }

  const links = [
    { href: "/dashboard", label: "My Sadhana", icon: "📿", show: true },
    { href: "/counsellor", label: `Mentees${pendingCount > 0 ? ` 🔴${pendingCount}` : ""}`, icon: "🤝", show: isCounsellor },
    { href: "/admin", label: "Admin", icon: "⚙️", show: isAdmin },
  ];

  return (
    <nav className="sticky top-0 z-50 glass-card rounded-none border-x-0 border-t-0 px-4 py-3">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <span className="text-2xl">🕉️</span>
          <span className="font-display font-bold text-white group-hover:text-saffron-400 transition-colors">
            SadhnaApp
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
          {links.filter((l) => l.show).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                pathname.startsWith(l.href)
                  ? "bg-saffron-600/20 text-saffron-400"
                  : "text-white/70 hover:text-white hover:bg-white/8"
              }`}
            >
              {l.icon} {l.label}
            </Link>
          ))}
        </div>

        {/* User + logout */}
        <div className="hidden md:flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-medium text-white">{displayName}</div>
            <div className="text-xs opacity-50">@{username}</div>
          </div>
          <button
            onClick={handleLogout}
            className="btn-ghost text-sm px-3 py-1.5"
          >
            Sign Out
          </button>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden text-white/70 hover:text-white p-2"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden mt-3 pt-3 border-t border-white/8 space-y-1">
          {links.filter((l) => l.show).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                pathname.startsWith(l.href)
                  ? "bg-saffron-600/20 text-saffron-400"
                  : "text-white/70"
              }`}
            >
              {l.icon} {l.label}
            </Link>
          ))}
          <div className="flex items-center justify-between px-4 py-2">
            <span className="text-sm text-white/60">@{username}</span>
            <button onClick={handleLogout} className="text-sm text-red-400 hover:text-red-300">
              Sign Out
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
