"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { usePortal } from "@/lib/store";
import { SmsCategory } from "@/lib/types";
import { AlertCircle, CheckCircle2, MessageSquareText, Send } from "lucide-react";

const TEMPLATES: { label: string; category: SmsCategory; text: string }[] = [
  {
    label: "Absent Alert",
    category: "Attendance",
    text: "Dear Parent, your ward was marked Absent today in EduPulse. Please share a leave note if applicable.",
  },
  {
    label: "Fee Due Reminder (₹)",
    category: "Fee Reminder",
    text: "Dear Parent, a tuition fee balance is pending for this term. Please clear the dues via the school portal.",
  },
  {
    label: "Daily Diary Update",
    category: "Diary",
    text: "EduPulse Daily Diary: Today's classwork and homework have been published. Please review with your child.",
  },
  {
    label: "Complaint Follow-up",
    category: "Complaint",
    text: "EduPulse Support: Your submitted complaint is under review. Our coordinator will contact you shortly.",
  },
];

export default function SmsCenterPage() {
  const { students, smsLogs, sendSms } = usePortal();

  const [selectedRoll, setSelectedRoll] = useState("");
  const [to, setTo] = useState("");
  const [category, setCategory] = useState<SmsCategory>("Custom");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSelectRoll = (roll: string) => {
    setSelectedRoll(roll);
    const st = students.find((s) => s.rollNumber.toLowerCase() === roll.trim().toLowerCase());
    if (st?.guardianPhone) {
      setTo(st.guardianPhone);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setToast(null);
    const st = students.find((s) => s.rollNumber.toLowerCase() === selectedRoll.trim().toLowerCase());
    const res = await sendSms({
      to,
      message,
      category,
      rollNumber: st?.rollNumber,
      studentName: st?.fullName,
    });
    setSending(false);
    if (!res.ok) {
      setToast({ type: "err", text: res.error || "Failed to send SMS." });
      return;
    }
    setToast({ type: "ok", text: `SMS ${res.status} to ${to} (${res.provider}).` });
    setMessage("");
  };

  return (
    <AppShell title="SMS Integration Center">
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
        {/* Left 2 cols: Dispatch Log */}
        <div className="xl:col-span-2 space-y-4">
          <div className="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">SMS Dispatch History</h2>
              <p className="text-xs text-slate-400">
                Set <code className="px-1 py-0.5 bg-white/10 rounded text-slate-200">TWILIO_ACCOUNT_SID</code>,{" "}
                <code className="px-1 py-0.5 bg-white/10 rounded text-slate-200">TWILIO_AUTH_TOKEN</code> &amp;{" "}
                <code className="px-1 py-0.5 bg-white/10 rounded text-slate-200">TWILIO_FROM_NUMBER</code> for live SMS delivery.
              </p>
            </div>
            <span className="rounded-full bg-cyan-500/15 border border-cyan-500/25 px-3 py-1 text-xs font-semibold text-cyan-300">
              {smsLogs.length} sent
            </span>
          </div>

          <div className="rounded-2xl bg-[#161920] border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-xs uppercase text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Recipient</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Message</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {smsLogs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-sm text-slate-400">
                        No SMS messages sent yet. Compose a message on the right or trigger alerts from Attendance, Fees, or Complaints.
                      </td>
                    </tr>
                  ) : (
                    smsLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5">
                          <div className="font-mono text-xs font-semibold text-cyan-300">{log.to}</div>
                          {log.rollNumber && (
                            <div className="text-xs text-slate-400">
                              {log.rollNumber} • {log.studentName}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-medium text-purple-300">
                            {log.category}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-300 max-w-md">{log.message}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              log.status === "Sent"
                                ? "bg-emerald-500/15 text-emerald-300"
                                : log.status === "Simulated"
                                  ? "bg-sky-500/15 text-sky-300"
                                  : "bg-rose-500/15 text-rose-300"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right col: Compose SMS */}
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5 h-fit space-y-4">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <MessageSquareText className="w-4 h-4 text-cyan-400" />
            Send SMS Notification
          </h2>

          <div>
            <div className="text-xs font-medium text-slate-400 mb-2">Quick Templates</div>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATES.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setCategory(t.category);
                    setMessage(t.text);
                  }}
                  className="rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-300 cursor-pointer"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSend} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Student Roll Number (optional)
              </label>
              <input
                value={selectedRoll}
                onChange={(e) => handleSelectRoll(e.target.value)}
                list="smsRolls"
                placeholder="Auto-fills guardian phone"
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
              <datalist id="smsRolls">
                {students.map((s) => (
                  <option key={s.id} value={s.rollNumber}>
                    {s.fullName} ({s.guardianPhone || "no phone"})
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Recipient Phone *</label>
              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm font-mono text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SmsCategory)}
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="Custom">Custom</option>
                <option value="Attendance">Attendance</option>
                <option value="Fee Reminder">Fee Reminder</option>
                <option value="Diary">Diary</option>
                <option value="Complaint">Complaint</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Message *</label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type SMS content..."
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-purple-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-cyan-500/20 hover:opacity-95 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              {sending ? "Sending..." : "Send SMS"}
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
