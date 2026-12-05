"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { feeBalanceDue, usePortal } from "@/lib/store";
import { AttendanceStatus } from "@/lib/types";
import { CheckCircle2, MessageSquareText } from "lucide-react";

const STATUSES: AttendanceStatus[] = ["Present", "Absent", "Late", "Excused"];

export default function AttendancePage() {
  const { students, attendance, fees, saveAttendance, sendSms } = usePortal();

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [classFilter, setClassFilter] = useState("");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<Record<string, { status: AttendanceStatus; remarks: string }>>({});
  const [savedMsg, setSavedMsg] = useState("");

  const filteredStudents = useMemo(() => {
    return students
      .filter((s) => !classFilter || s.className === classFilter)
      .filter((s) => {
        if (!search.trim()) return true;
        const q = search.trim().toLowerCase();
        return s.rollNumber.toLowerCase().includes(q) || s.fullName.toLowerCase().includes(q);
      });
  }, [students, classFilter, search]);

  useEffect(() => {
    const next: Record<string, { status: AttendanceStatus; remarks: string }> = {};
    for (const s of filteredStudents) {
      const rec = attendance.find((a) => a.studentId === s.id && a.date === selectedDate);
      next[s.id] = {
        status: rec?.status ?? "Present",
        remarks: rec?.remarks ?? "",
      };
    }
    setDraft(next);
  }, [filteredStudents, attendance, selectedDate]);

  const counts = useMemo(() => {
    const c = { Present: 0, Absent: 0, Late: 0, Excused: 0 };
    for (const s of filteredStudents) {
      const st = draft[s.id]?.status ?? "Present";
      c[st]++;
    }
    return c;
  }, [filteredStudents, draft]);

  const markAllPresent = () => {
    setDraft((prev) => {
      const next = { ...prev };
      for (const s of filteredStudents) {
        next[s.id] = { status: "Present", remarks: prev[s.id]?.remarks ?? "" };
      }
      return next;
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveAttendance(
      selectedDate,
      filteredStudents.map((s) => ({
        studentId: s.id,
        status: draft[s.id]?.status ?? "Present",
        remarks: draft[s.id]?.remarks ?? "",
      }))
    );
    setSavedMsg(`Attendance register saved for ${selectedDate} (${filteredStudents.length} students).`);
    setTimeout(() => setSavedMsg(""), 3500);
  };

  const notifyAbsentSms = async () => {
    const targets = filteredStudents.filter((s) => {
      const st = draft[s.id]?.status ?? "Present";
      return (st === "Absent" || st === "Late") && s.guardianPhone.trim().length > 0;
    });
    if (targets.length === 0) {
      setSavedMsg("No Absent/Late students with a guardian phone number found.");
      setTimeout(() => setSavedMsg(""), 3500);
      return;
    }
    let count = 0;
    for (const s of targets) {
      const st = draft[s.id]?.status ?? "Absent";
      const res = await sendSms({
        to: s.guardianPhone,
        category: "Attendance",
        rollNumber: s.rollNumber,
        studentName: s.fullName,
        message: `EduPulse Alert: ${s.fullName} (Roll #${s.rollNumber}) was marked ${st} on ${selectedDate}.`,
      });
      if (res.ok) count++;
    }
    setSavedMsg(`Sent ${count} SMS alert(s) to Absent/Late guardians.`);
    setTimeout(() => setSavedMsg(""), 4000);
  };

  return (
    <AppShell title="Attendance Register">
      {savedMsg && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedMsg}</span>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl bg-[#161920] border border-white/10 p-4 mb-6 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Register Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-400 mb-1">Class</label>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
          >
            <option value="">All Classes</option>
            <option value="Grade 10-A">Grade 10-A</option>
            <option value="Grade 10-B">Grade 10-B</option>
            <option value="Grade 11-A">Grade 11-A</option>
            <option value="Grade 12-A">Grade 12-A</option>
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-slate-400 mb-1">Search Roll # or Name</label>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="e.g. 2026-10A-01"
            className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3">
          <div className="text-xs font-medium text-emerald-400">Present</div>
          <div className="text-xl font-bold text-white">{counts.Present}</div>
        </div>
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/20 px-4 py-3">
          <div className="text-xs font-medium text-rose-400">Absent</div>
          <div className="text-xl font-bold text-white">{counts.Absent}</div>
        </div>
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-4 py-3">
          <div className="text-xs font-medium text-amber-400">Late</div>
          <div className="text-xl font-bold text-white">{counts.Late}</div>
        </div>
        <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 px-4 py-3">
          <div className="text-xs font-medium text-sky-400">Excused</div>
          <div className="text-xl font-bold text-white">{counts.Excused}</div>
        </div>
      </div>

      {/* Register Table */}
      <form onSubmit={handleSave} className="rounded-2xl bg-[#161920] border border-white/10 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="text-sm font-semibold text-white">Roll Call — {selectedDate}</h2>
            <p className="text-xs text-slate-400">Mark attendance status and save changes to the register.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={notifyAbsentSms}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              Notify Absent (SMS)
            </button>
            <button
              type="button"
              onClick={markAllPresent}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Mark All Present
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-purple-500/20 hover:opacity-95 cursor-pointer"
            >
              Save Attendance
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase text-slate-400 border-b border-white/10">
              <tr>
                <th className="px-5 py-3 font-semibold">Roll #</th>
                <th className="px-5 py-3 font-semibold">Student</th>
                <th className="px-5 py-3 font-semibold">Overall %</th>
                <th className="px-5 py-3 font-semibold">Fee Due</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-400">
                    No students enrolled yet. Enroll students from the{" "}
                    <Link href="/" className="text-purple-400 hover:underline">
                      Dashboard
                    </Link>{" "}
                    to mark attendance.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => {
                  const recs = attendance.filter((a) => a.studentId === s.id);
                  const pres = recs.filter((a) => a.status === "Present" || a.status === "Late").length;
                  const pct = recs.length > 0 ? Math.round((pres * 1000) / recs.length) / 10 : 100;
                  const pendingFee = fees
                    .filter((f) => f.studentId === s.id)
                    .reduce((sum, f) => sum + feeBalanceDue(f), 0);
                  const row = draft[s.id] ?? { status: "Present" as AttendanceStatus, remarks: "" };

                  return (
                    <tr key={s.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-purple-300">
                        {s.rollNumber}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-white">{s.fullName}</div>
                        <div className="text-xs text-slate-400">{s.className}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            pct >= 85
                              ? "bg-emerald-500/15 text-emerald-300"
                              : pct >= 75
                                ? "bg-amber-500/15 text-amber-300"
                                : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {pct}%
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {pendingFee > 0 ? (
                          <span className="font-semibold text-rose-400">
                            ₹{pendingFee.toLocaleString("en-IN")}
                          </span>
                        ) : (
                          <span className="text-emerald-400 font-medium">Cleared</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={row.status}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [s.id]: { ...row, status: e.target.value as AttendanceStatus },
                            }))
                          }
                          className="rounded-lg bg-[#1c202a] border border-white/10 px-2.5 py-1.5 text-xs font-medium text-white focus:border-purple-500 focus:outline-none"
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        <input
                          value={row.remarks}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              [s.id]: { ...row, remarks: e.target.value },
                            }))
                          }
                          placeholder="Optional note..."
                          className="w-full min-w-[160px] rounded-lg bg-[#1c202a] border border-white/10 px-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </form>
    </AppShell>
  );
}
