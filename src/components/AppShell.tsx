"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpenText,
  Calendar,
  CalendarCheck2,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Sparkles,
  Wallet,
} from "lucide-react";
import { SharkTechLogo } from "./SharkTechLogo";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard, color: "text-purple-400" },
  { href: "/attendance", label: "Attendance", icon: CalendarCheck2, color: "text-indigo-400" },
  { href: "/fees", label: "Fees", icon: Wallet, color: "text-pink-400" },
  { href: "/diary", label: "Daily Diary", icon: BookOpenText, color: "text-sky-400" },
  { href: "/complaints", label: "Complaints & LLM", icon: Sparkles, color: "text-violet-400" },
  { href: "/sms", label: "SMS Center", icon: MessageSquareText, color: "text-cyan-400" },
];

export function AppShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const todayStr = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "2-digit",
    year: "numeric",
  });

  const navClass = (href: string) =>
    pathname === href
      ? "flex items-center gap-3 rounded-xl bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-pink-500/20 border border-purple-500/30 px-3.5 py-2.5 text-sm font-semibold text-white shadow-sm"
      : "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-400 hover:bg-white/5 hover:text-slate-100 transition-colors";

  return (
    <div className="min-h-full flex bg-[#0d0f13]">
      {/* Dark Bento Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-[#13161c] border-r border-white/10">
        <div className="flex items-center gap-3 h-20 px-6 border-b border-white/10">
          <SharkTechLogo size={40} />
          <div>
            <div className="text-base font-bold tracking-tight text-white">EduPulse</div>
            <div className="text-xs font-semibold bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              sharkTech
            </div>
          </div>
        </div>

        <nav className="flex-1 px-4 py-5 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className={navClass(item.href)}>
                <Icon className={`w-4 h-4 ${item.color}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="rounded-xl bg-[#191d26] p-3.5 border border-white/10">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                admin
              </span>
              <button
                onClick={handleLogout}
                className="text-pink-400 hover:text-pink-300 font-medium cursor-pointer"
              >
                Sign out
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
              Set <code className="px-1 py-0.5 bg-white/10 rounded text-slate-200">GEMINI_API_KEY</code> in Vercel for live Gemini triage.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/10 bg-[#0d0f13]/85 backdrop-blur px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:bg-white/10"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-white tracking-tight">{title}</h1>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#161920] border border-white/10 px-3 py-1.5 font-medium text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-purple-400" />
              {todayStr}
            </span>
            <button
              onClick={handleLogout}
              className="lg:hidden rounded-lg bg-white/5 px-3 py-1.5 text-xs font-medium text-pink-400"
            >
              Sign out
            </button>
          </div>
        </header>

        {mobileOpen && (
          <div className="lg:hidden border-b border-white/10 bg-[#13161c] px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={navClass(item.href)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
