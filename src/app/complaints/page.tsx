"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { feeBalanceDue, usePortal } from "@/lib/store";
import { Complaint, ComplaintStatus } from "@/lib/types";
import { AlertCircle, Bot, CheckCircle2, MessageSquareText, RefreshCw, Sparkles } from "lucide-react";

export default function ComplaintsPage() {
  const {
    students,
    attendance,
    fees,
    complaints,
    addComplaint,
    updateComplaintAnalysis,
    updateComplaintStatus,
    sendSms,
  } = usePortal();

  const [rollFilter, setRollFilter] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [submittedBy, setSubmittedBy] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const matchedStudent = useMemo(() => {
    const q = rollNumber.trim().toLowerCase();
    if (!q) return null;
    return students.find((s) => s.rollNumber.toLowerCase() === q) ?? null;
  }, [rollNumber, students]);

  const studentStats = (studentId: string) => {
    const recs = attendance.filter((a) => a.studentId === studentId);
    const totalDays = recs.length;
    const presentDays = recs.filter((a) => a.status === "Present" || a.status === "Late").length;
    const absentDays = recs.filter((a) => a.status === "Absent").length;
    const attendancePct = totalDays > 0 ? Math.round((presentDays * 1000) / totalDays) / 10 : 100;
    const sFees = fees.filter((f) => f.studentId === studentId);
    const totalDue = sFees.reduce((sum, f) => sum + feeBalanceDue(f), 0);
    const overdueCount = sFees.filter((f) => f.status === "Overdue").length;
    const latestFeeStatus = sFees[0]?.status ?? "No Records";
    return { totalDays, absentDays, attendancePct, totalDue, overdueCount, latestFeeStatus };
  };

  const previewStats = matchedStudent ? studentStats(matchedStudent.id) : null;

  const filteredComplaints = useMemo(() => {
    if (!rollFilter.trim()) return complaints;
    const q = rollFilter.trim().toLowerCase();
    return complaints.filter((c) => c.rollNumber.toLowerCase().includes(q));
  }, [complaints, rollFilter]);

  const runLlmAnalysis = async (
    studentId: string,
    cSubject: string,
    cDescription: string
  ) => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return null;
    const stats = studentStats(st.id);
    const res = await fetch("/api/complaints/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rollNumber: st.rollNumber,
        fullName: st.fullName,
        className: st.className,
        guardianName: st.guardianName,
        guardianPhone: st.guardianPhone,
        ...stats,
        subject: cSubject,
        description: cDescription,
      }),
    });
    if (!res.ok) return null;
    return await res.json();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matchedStudent) {
      setToast({
        type: "err",
        text: `No student found with Roll Number '${rollNumber}'. Enroll the student on the Dashboard first.`,
      });
      return;
    }
    setSubmitting(true);
    setToast(null);
    const analysis = await runLlmAnalysis(matchedStudent.id, subject.trim(), description.trim());
    if (!analysis) {
      setToast({ type: "err", text: "LLM analysis failed." });
      setSubmitting(false);
      return;
    }

    addComplaint({
      studentId: matchedStudent.id,
      rollNumber: matchedStudent.rollNumber,
      submittedBy:
        submittedBy.trim() ||
        (matchedStudent.guardianName ? `${matchedStudent.guardianName} (Parent)` : matchedStudent.fullName),
      subject: subject.trim(),
      description: description.trim(),
      category: analysis.category,
      priority: analysis.priority,
      status: "Open",
      llmContextSummary: analysis.llmContextSummary,
      llmSuggestedResponse: analysis.llmSuggestedResponse,
      llmActionPlan: analysis.llmActionPlan,
      llmProvider: analysis.llmProvider,
    });

    setToast({
      type: "ok",
      text: `Complaint logged & analyzed by LLM for Roll #${matchedStudent.rollNumber} (${analysis.category} / ${analysis.priority} Priority).`,
    });
    setRollNumber("");
    setSubmittedBy("");
    setSubject("");
    setDescription("");
    setSubmitting(false);
  };

  const handleReanalyze = async (c: Complaint) => {
    const analysis = await runLlmAnalysis(c.studentId, c.subject, c.description);
    if (!analysis) return;
    updateComplaintAnalysis(c.id, analysis);
    setToast({ type: "ok", text: `Re-analyzed complaint for Roll #${c.rollNumber}.` });
  };

  return (
    <AppShell title="Complaints & LLM Triage">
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

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          <div className="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Filter by Student Roll Number
              </label>
              <input
                value={rollFilter}
                onChange={(e) => setRollFilter(e.target.value)}
                placeholder="e.g. 2026-10A-01"
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>
            {rollFilter && (
              <button
                type="button"
                onClick={() => setRollFilter("")}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
              >
                Clear
              </button>
            )}
          </div>

          {filteredComplaints.length === 0 ? (
            <div className="rounded-2xl bg-[#161920] border border-white/10 p-10 text-center text-sm text-slate-400">
              No complaints found. Log a complaint by Student Roll Number on the right.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredComplaints.map((c) => {
                const st = students.find((s) => s.id === c.studentId);
                const priorityBadge =
                  c.priority === "Urgent" || c.priority === "High"
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : c.priority === "Low"
                      ? "bg-white/10 text-slate-300 border-white/15"
                      : "bg-amber-500/15 text-amber-300 border-amber-500/30";

                return (
                  <div key={c.id} className="rounded-2xl bg-[#161920] border border-white/10 p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-purple-500/15 text-purple-300 px-2.5 py-1 rounded-lg">
                          Roll #{c.rollNumber}
                        </span>
                        <span className="text-sm font-semibold text-white">{st?.fullName}</span>
                        <span className="text-xs text-slate-400">({st?.className})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${priorityBadge}`}>
                          {c.priority} Priority
                        </span>
                        <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                          {c.category}
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-white">{c.subject}</h3>
                      <p className="mt-1 text-sm text-slate-300">{c.description}</p>
                      <p className="mt-1.5 text-xs text-slate-500">
                        Submitted by {c.submittedBy}
                      </p>
                    </div>

                    <div className="rounded-xl bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-purple-500/25 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-300">
                          <Sparkles className="w-4 h-4 text-pink-400" />
                          LLM Roll-Number Context &amp; Draft Response
                        </div>
                        <span className="text-[11px] text-purple-300/80 font-medium">{c.llmProvider}</span>
                      </div>

                      <div className="text-xs text-slate-200 bg-[#13161c]/80 rounded-lg p-3 border border-white/10">
                        <span className="font-semibold text-white">Student Standing &amp; Summary:</span>{" "}
                        {c.llmContextSummary}
                      </div>

                      <div className="text-xs text-slate-200 bg-[#13161c]/90 rounded-lg p-3 border border-white/10">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-white">Suggested Parent Response:</span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={async () => {
                                if (!st?.guardianPhone) {
                                  setToast({ type: "err", text: "No guardian phone on file for this student." });
                                  return;
                                }
                                const res = await sendSms({
                                  to: st.guardianPhone,
                                  category: "Complaint",
                                  rollNumber: c.rollNumber,
                                  studentName: st.fullName,
                                  message: c.llmSuggestedResponse,
                                });
                                setToast(
                                  res.ok
                                    ? { type: "ok", text: `Complaint response SMS ${res.status} to ${st.guardianPhone}.` }
                                    : { type: "err", text: res.error || "SMS failed." }
                                );
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:underline cursor-pointer"
                            >
                              <MessageSquareText className="w-3 h-3" />
                              Send SMS
                            </button>
                            <button
                              type="button"
                              onClick={() => navigator.clipboard.writeText(c.llmSuggestedResponse)}
                              className="text-[11px] font-medium text-pink-400 hover:underline cursor-pointer"
                            >
                              Copy
                            </button>
                          </div>
                        </div>
                        <div className="whitespace-pre-line leading-relaxed text-slate-300">
                          {c.llmSuggestedResponse}
                        </div>
                      </div>

                      <div className="text-xs text-slate-200 bg-[#13161c]/80 rounded-lg p-3 border border-white/10">
                        <span className="font-semibold text-white block mb-1">Recommended Staff Action Plan:</span>
                        <div className="whitespace-pre-line leading-relaxed text-slate-300">
                          {c.llmActionPlan}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => handleReanalyze(c)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/30 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Re-analyze with LLM
                      </button>

                      <select
                        value={c.status}
                        onChange={(e) => updateComplaintStatus(c.id, e.target.value as ComplaintStatus)}
                        className="rounded-lg bg-[#1c202a] border border-white/10 px-2.5 py-1.5 text-xs text-white font-medium"
                      >
                        <option value="Open">Open</option>
                        <option value="InReview">InReview</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Submit Complaint */}
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5 h-fit space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-pink-400" />
            Log Complaint with LLM Triage
          </h2>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Student Roll Number *</label>
              <input
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                list="complaintRolls"
                placeholder="e.g. 2026-10A-01"
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm font-mono text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
              <datalist id="complaintRolls">
                {students.map((s) => (
                  <option key={s.id} value={s.rollNumber}>
                    {s.fullName} ({s.className})
                  </option>
                ))}
              </datalist>
            </div>

            {matchedStudent && previewStats && (
              <div className="rounded-xl bg-purple-500/10 border border-purple-500/25 p-3 text-xs space-y-1">
                <div className="font-semibold text-white">
                  {matchedStudent.fullName} • {matchedStudent.className}
                </div>
                <div className="text-purple-200">
                  Attendance: {previewStats.attendancePct}% ({previewStats.absentDays} absences) • Fee Due: ₹
                  {previewStats.totalDue.toLocaleString("en-IN")}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Submitted By</label>
              <input
                value={submittedBy}
                onChange={(e) => setSubmittedBy(e.target.value)}
                placeholder="Parent / Student / Teacher name"
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Complaint Subject *</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the issue"
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Details *</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue. The LLM will automatically pull attendance & fee records for this Roll Number..."
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-500/20 hover:opacity-95 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {submitting ? "Analyzing..." : "Submit & Analyze with LLM"}
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
