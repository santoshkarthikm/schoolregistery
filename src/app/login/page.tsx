"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, BookOpen, CalendarCheck2, Sparkles, UserPlus, Wallet } from "lucide-react";
import { SharkTechLogo } from "@/components/SharkTechLogo";

const CLASSES = ["Grade 10-A", "Grade 10-B", "Grade 11-A"];

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [selectedClass, setSelectedClass] = useState("Grade 10-A");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          username,
          password,
          selectedClass,
          fullName,
          email,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100">
      {/* Left Showcase Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-12 bg-[#0d0f13] text-white relative overflow-hidden">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-purple-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />

        <div className="relative flex items-center gap-3.5">
          <SharkTechLogo size={48} />
          <div>
            <div className="text-xl font-extrabold tracking-tight text-white">EduPulse</div>
            <div className="text-xs font-semibold tracking-wide bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
              sharkTech
            </div>
          </div>
        </div>

        <div className="relative max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-cyan-300">
            <Sparkles className="w-3.5 h-3.5" />
            Smart School Operations Suite
          </div>
          <h2 className="text-4xl font-extrabold tracking-tight leading-tight">
            Attendance, Rupees Fee Ledger, Daily Diary &amp; AI Triage.
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Built by sharkTech for modern classrooms — track daily roll calls, manage fee dues in ₹, publish class diaries, and resolve student complaints with roll-number LLM context.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
              <CalendarCheck2 className="w-4 h-4 text-indigo-400 mb-2" />
              <div className="text-xs font-semibold text-white">Attendance Register</div>
              <div className="text-[11px] text-slate-400 mt-0.5">One-click roll call</div>
            </div>
            <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
              <Wallet className="w-4 h-4 text-pink-400 mb-2" />
              <div className="text-xs font-semibold text-white">Fee Ledger (₹)</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Invoices &amp; receipts</div>
            </div>
            <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
              <BookOpen className="w-4 h-4 text-cyan-400 mb-2" />
              <div className="text-xs font-semibold text-white">Daily Diary</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Publish homework daily</div>
            </div>
            <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
              <Sparkles className="w-4 h-4 text-purple-400 mb-2" />
              <div className="text-xs font-semibold text-white">LLM Complaints</div>
              <div className="text-[11px] text-slate-400 mt-0.5">Roll-number AI triage</div>
            </div>
          </div>
        </div>

        <div className="relative text-xs text-slate-500">
          © 2026 EduPulse by sharkTech
        </div>
      </div>

      {/* Right Side Login / Sign Up Screen */}
      <div className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-4 sm:p-8 lg:p-10">
        <div className="w-full max-w-md rounded-[28px] bg-white/90 backdrop-blur-xl shadow-2xl shadow-purple-500/15 border border-white p-7 sm:p-9">
          {/* Brand beside Dolphin-above-sea-level logo */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <SharkTechLogo size={46} />
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">EduPulse</h1>
                <p className="text-xs font-semibold bg-gradient-to-r from-cyan-600 to-purple-600 bg-clip-text text-transparent">
                  sharkTech
                </p>
              </div>
            </div>

            {/* Modern Sign In / Sign Up Switch */}
            <div className="inline-flex rounded-full bg-slate-100 p-1 border border-slate-200/70">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError("");
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  mode === "signin"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError("");
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  mode === "signup"
                    ? "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            {mode === "signin"
              ? "Sign in to manage attendance, fees, diary, and LLM complaints."
              : "Create a new teacher or admin account to access EduPulse."}
          </p>

          {error && (
            <div className="mt-4 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-2">
                Select your class
              </label>
              <div className="grid grid-cols-3 gap-2">
                {CLASSES.map((cls) => {
                  const active = selectedClass === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setSelectedClass(cls)}
                      className={`rounded-full py-2.5 px-2 text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-md shadow-purple-500/25"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80"
                      }`}
                    >
                      {cls}
                    </button>
                  );
                })}
              </div>
            </div>

            {mode === "signup" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Full Name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Kavya Sharma"
                    required
                    className="w-full rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="teacher@school.edu"
                    required
                    className="w-full rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Username</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={mode === "signin" ? "admin" : "Choose username"}
                required
                autoComplete="username"
                className="w-full rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••"
                required
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                className="w-full rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
              />
            </div>

            <div className="pt-1 space-y-2.5">
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full py-3.5 px-6 text-sm font-bold text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shadow-lg shadow-purple-500/30 hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                {loading
                  ? "Please wait..."
                  : mode === "signin"
                    ? "Sign in to portal"
                    : "Create account & Sign in"}
              </button>

              {mode === "signin" ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError("");
                  }}
                  className="w-full rounded-full py-3 px-6 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-purple-600" />
                  New here? Sign up
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError("");
                  }}
                  className="w-full rounded-full py-3 px-6 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200/80 border border-slate-200/80 transition-all cursor-pointer"
                >
                  Already have an account? Sign in
                </button>
              )}
            </div>
          </form>

          <p className="mt-4 text-center text-[11px] text-slate-400">
            Default admin: <span className="font-semibold text-slate-600">admin</span> /{" "}
            <span className="font-semibold text-slate-600">admin</span>
          </p>
        </div>
      </div>
    </div>
  );
}
