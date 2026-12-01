"use client";

import Link from "next/link";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { feeBalanceDue, feeTotalPayable, usePortal } from "@/lib/store";
import { CheckCircle2, AlertCircle, UserPlus } from "lucide-react";

export default function DashboardPage() {
  const { students, attendance, fees, diary, complaints, addStudent } = usePortal();

  const [rollNumber, setRollNumber] = useState("");
  const [fullName, setFullName] = useState("");
  const [className, setClassName] = useState("Grade 10-A");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const todayAtt = attendance.filter((a) => a.date === today);
  const presentToday = todayAtt.filter((a) => a.status === "Present" || a.status === "Late").length;
  const absentToday = todayAtt.filter((a) => a.status === "Absent").length;
  const attRate = todayAtt.length > 0 ? Math.round((presentToday * 1000) / todayAtt.length) / 10 : 0;

  const totalCollected = fees.reduce((sum, f) => sum + f.amountPaid, 0);
  const totalPending = fees.reduce((sum, f) => sum + feeBalanceDue(f), 0);
  const totalBilled = fees.reduce((sum, f) => sum + feeTotalPayable(f), 0);
  const feePct = totalBilled > 0 ? Math.round((totalCollected * 100) / totalBilled) : 100;
  const overdueCount = fees.filter((f) => f.status === "Overdue").length;
  const openComplaints = complaints.filter((c) => c.status !== "Resolved").length;

  const publishedDiary = diary.filter((d) => d.isPublished).slice(0, 3);

  const handleEnroll = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addStudent({
      rollNumber,
      fullName,
      className,
      guardianName,
      guardianPhone,
      email: "",
    });
    if (!res.ok) {
      setToast({ type: "err", text: res.error || "Failed to enroll student." });
      return;
    }
    setToast({ type: "ok", text: `Student ${fullName} (${rollNumber.toUpperCase()}) enrolled.` });
    setRollNumber("");
    setFullName("");
    setGuardianName("");
    setGuardianPhone("");
  };

  return (
    <AppShell title="Dashboard">
      {toast && (
        <div
          className={`mb-5 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm border ${
            toast.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          {toast.type === "ok" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Top 4 Bento KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-[#161920] p-5 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Students</span>
            <span className="h-2 w-2 rounded-full bg-indigo-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">{students.length}</div>
          <div className="mt-2 text-xs text-slate-400">Enrolled across classes</div>
        </div>

        <div className="rounded-2xl bg-[#161920] p-5 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Attendance today</span>
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">{attRate}%</div>
          <div className="mt-2 text-xs text-slate-400">
            {presentToday} present • {absentToday} absent
          </div>
        </div>

        <div className="rounded-2xl bg-[#161920] p-5 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Fees collected</span>
            <span className="h-2 w-2 rounded-full bg-purple-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">₹{totalCollected.toLocaleString("en-IN")}</div>
          <div className="mt-2 text-xs text-slate-400">₹{totalPending.toLocaleString("en-IN")} pending</div>
        </div>

        <div className="rounded-2xl bg-[#161920] p-5 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">LLM Complaints</span>
            <span className="h-2 w-2 rounded-full bg-pink-400" />
          </div>
          <div className="mt-2 text-3xl font-bold text-white">{openComplaints}</div>
          <div className="mt-2 text-xs text-slate-400">Active roll-number tickets</div>
        </div>
      </div>

      {/* Middle Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="lg:col-span-2 rounded-2xl bg-[#161920] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Attendance to date</h2>
            <Link href="/attendance" className="text-xs font-medium text-purple-400 hover:text-purple-300">
              Open register &rarr;
            </Link>
          </div>
          {students.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">No students enrolled yet.</div>
          ) : (
            <div className="space-y-3">
              {students.slice(0, 5).map((s) => {
                const recs = attendance.filter((a) => a.studentId === s.id);
                const pres = recs.filter((a) => a.status === "Present" || a.status === "Late").length;
                const pct = recs.length > 0 ? Math.round((pres * 100) / recs.length) : 100;
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-slate-400">{s.rollNumber}</span>
                      <span className="text-sm font-medium text-slate-200">{s.fullName}</span>
                      <span className="text-xs text-slate-500 hidden sm:inline">{s.className}</span>
                    </div>
                    <span
                      className={`text-sm font-semibold ${
                        pct >= 85 ? "text-emerald-400" : pct >= 75 ? "text-amber-400" : "text-rose-400"
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white">Fee details</h2>
              <Link href="/fees" className="text-xs font-medium text-purple-400 hover:text-purple-300">
                Ledger &rarr;
              </Link>
            </div>
            <div className="text-xs text-slate-400">Balance due:</div>
            <div className="mt-1 text-2xl font-bold text-white">₹{totalPending.toLocaleString("en-IN")}</div>
            <div className="mt-4 h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500"
                style={{ width: `${feePct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
              <span>{feePct}% collected</span>
              <span className="text-rose-400 font-medium">{overdueCount} overdue</span>
            </div>
          </div>
          <Link
            href="/fees"
            className="mt-5 block text-center rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 py-2.5 text-xs font-semibold text-white shadow-md shadow-purple-500/20 hover:opacity-95"
          >
            Manage Fee Ledger
          </Link>
        </div>
      </div>

      {/* Bottom Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Daily Diary</h2>
            <Link href="/diary" className="text-xs font-medium text-purple-400 hover:text-purple-300">
              Publish &rarr;
            </Link>
          </div>
          {publishedDiary.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">No diary entries published yet.</div>
          ) : (
            <div className="space-y-3">
              {publishedDiary.map((d) => (
                <div key={d.id} className="rounded-xl bg-[#1c202a] border border-white/5 p-3.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="text-purple-300 font-medium">
                      {d.className} • {d.subject}
                    </span>
                    <span>{d.date}</span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-white">{d.title}</div>
                  {d.homework && <div className="mt-1.5 text-xs text-amber-300/90">HW: {d.homework}</div>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">LLM Complaints</h2>
            <Link href="/complaints" className="text-xs font-medium text-purple-400 hover:text-purple-300">
              Open desk &rarr;
            </Link>
          </div>
          {complaints.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">No complaints logged yet.</div>
          ) : (
            <div className="space-y-3">
              {complaints.slice(0, 3).map((c) => (
                <div key={c.id} className="rounded-xl bg-[#1c202a] border border-white/5 p-3.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-semibold text-indigo-300">{c.rollNumber}</span>
                    <span
                      className={`font-semibold ${
                        c.priority === "High" || c.priority === "Urgent" ? "text-rose-400" : "text-amber-400"
                      }`}
                    >
                      {c.priority}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-white">{c.subject}</div>
                  <div className="mt-1 text-xs text-slate-400 line-clamp-2">{c.llmContextSummary}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5">
          <h2 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-purple-400" />
            Quick Enroll Student
          </h2>
          <form onSubmit={handleEnroll} className="space-y-3">
            <input
              value={rollNumber}
              onChange={(e) => setRollNumber(e.target.value)}
              placeholder="Roll # (e.g. 2026-10A-01)"
              required
              className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
            />
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              required
              className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
            />
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
            >
              <option value="Grade 10-A">Grade 10-A</option>
              <option value="Grade 10-B">Grade 10-B</option>
              <option value="Grade 11-A">Grade 11-A</option>
              <option value="Grade 12-A">Grade 12-A</option>
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                placeholder="Guardian"
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
              <input
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="Phone"
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-500/20 hover:opacity-95 transition-opacity cursor-pointer"
            >
              Enroll Student
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
