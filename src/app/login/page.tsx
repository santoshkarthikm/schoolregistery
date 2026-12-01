"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, GraduationCap, UserCheck } from "lucide-react";

const CLASSES = ["Grade 10-A", "Grade 10-B", "Grade 11-A"];

export default function LoginPage() {
  const router = useRouter();
  const [selectedClass, setSelectedClass] = useState("Grade 10-A");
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
        body: JSON.stringify({ username, password, selectedClass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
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
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100">
      <div className="w-full max-w-md rounded-[28px] bg-white/90 backdrop-blur-xl shadow-2xl shadow-purple-500/10 border border-white p-8 sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-5">
            <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-lg shadow-purple-500/30 flex items-center justify-center">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 h-7 w-7 rounded-xl bg-slate-900 border-2 border-white flex items-center justify-center shadow">
              <UserCheck className="w-3.5 h-3.5 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">EduPulse</h1>
          <p className="mt-1 text-sm text-slate-500">Admin &amp; class teacher sign in</p>
        </div>

        {error && (
          <div className="mt-5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-2.5">
              Select your class
            </label>
            <div className="space-y-2.5">
              {CLASSES.map((cls) => {
                const active = selectedClass === cls;
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setSelectedClass(cls)}
                    className={`w-full rounded-full py-3 px-4 text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white shadow-md shadow-purple-500/25"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200/70"
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1.5">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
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
              autoComplete="current-password"
              className="w-full rounded-2xl bg-slate-50 border border-slate-200/80 px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:bg-white focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full py-3.5 px-6 text-sm font-bold text-white bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 shadow-lg shadow-purple-500/30 hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in to portal"}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] text-slate-400">
          Default credentials: <span className="font-semibold text-slate-600">admin</span> /{" "}
          <span className="font-semibold text-slate-600">admin</span>
        </p>
      </div>
    </div>
  );
}
