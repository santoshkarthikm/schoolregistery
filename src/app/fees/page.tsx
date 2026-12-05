"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { feeBalanceDue, feeTotalPayable, usePortal } from "@/lib/store";
import { FeeStatus } from "@/lib/types";
import { AlertCircle, CheckCircle2, FilePlus2, MessageSquareText } from "lucide-react";

export default function FeesPage() {
  const { students, fees, addFeeInvoice, recordFeePayment, sendSms } = usePortal();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // New invoice form
  const [rollNumber, setRollNumber] = useState("");
  const [termTitle, setTermTitle] = useState("Term 2 Tuition & Lab");
  const [tuitionAmount, setTuitionAmount] = useState("12000");
  const [additionalFees, setAdditionalFees] = useState("1500");
  const [discountAmount, setDiscountAmount] = useState("0");
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState("");

  // Per-row payment draft
  const [payDraft, setPayDraft] = useState<Record<string, { amount: string; method: string }>>({});

  const totals = useMemo(() => {
    const billed = fees.reduce((s, f) => s + feeTotalPayable(f), 0);
    const collected = fees.reduce((s, f) => s + f.amountPaid, 0);
    const outstanding = fees.reduce((s, f) => s + feeBalanceDue(f), 0);
    const overdue = fees.filter((f) => f.status === "Overdue").length;
    return { billed, collected, outstanding, overdue };
  }, [fees]);

  const filteredFees = useMemo(() => {
    return fees.filter((f) => {
      if (statusFilter && f.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const student = students.find((s) => s.id === f.studentId);
      return (
        (student?.rollNumber.toLowerCase().includes(q) ?? false) ||
        (student?.fullName.toLowerCase().includes(q) ?? false) ||
        f.termTitle.toLowerCase().includes(q)
      );
    });
  }, [fees, students, statusFilter, search]);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addFeeInvoice({
      rollNumber,
      termTitle,
      tuitionAmount: Number(tuitionAmount),
      additionalFees: Number(additionalFees),
      discountAmount: Number(discountAmount),
      dueDate,
      notes,
    });
    if (!res.ok) {
      setToast({ type: "err", text: res.error || "Could not create invoice." });
      return;
    }
    setToast({ type: "ok", text: `Fee invoice created for Roll #${rollNumber.toUpperCase()}.` });
    setRollNumber("");
    setNotes("");
  };

  return (
    <AppShell title="Fee Details & Ledger">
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
          <div className="text-xs font-medium text-slate-400">Total Billed</div>
          <div className="mt-1 text-2xl font-bold text-white">₹{totals.billed.toLocaleString("en-IN")}</div>
        </div>
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
          <div className="text-xs font-medium text-emerald-400">Collected</div>
          <div className="mt-1 text-2xl font-bold text-emerald-300">₹{totals.collected.toLocaleString("en-IN")}</div>
        </div>
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
          <div className="text-xs font-medium text-amber-400">Outstanding Balance</div>
          <div className="mt-1 text-2xl font-bold text-amber-300">₹{totals.outstanding.toLocaleString("en-IN")}</div>
        </div>
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-4">
          <div className="text-xs font-medium text-rose-400">Overdue Accounts</div>
          <div className="mt-1 text-2xl font-bold text-rose-300">{totals.overdue}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          <div className="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-medium text-slate-400 mb-1">Search Roll # / Student / Term</label>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="e.g. 2026-10A-01 or Term 2"
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="">All Statuses</option>
                {(["Paid", "Partial", "Pending", "Overdue"] as FeeStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-[#161920] border border-white/10 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-xs uppercase text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Student</th>
                    <th className="px-4 py-3 font-semibold">Term &amp; Due</th>
                    <th className="px-4 py-3 font-semibold">Payable / Paid</th>
                    <th className="px-4 py-3 font-semibold">Balance</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Record Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredFees.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm text-slate-400">
                        No fee records found. Issue a fee invoice using the form on the right.
                      </td>
                    </tr>
                  ) : (
                    filteredFees.map((f) => {
                      const student = students.find((s) => s.id === f.studentId);
                      const total = feeTotalPayable(f);
                      const balance = feeBalanceDue(f);
                      const badge =
                        f.status === "Paid"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : f.status === "Partial"
                            ? "bg-sky-500/15 text-sky-300"
                            : f.status === "Overdue"
                              ? "bg-rose-500/15 text-rose-300"
                              : "bg-amber-500/15 text-amber-300";
                      const p = payDraft[f.id] ?? { amount: String(balance), method: "UPI" };

                      return (
                        <tr key={f.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3.5">
                            <div className="font-mono text-xs font-semibold text-purple-300">
                              {student?.rollNumber}
                            </div>
                            <div className="font-medium text-white">{student?.fullName}</div>
                            <div className="text-xs text-slate-400">{student?.className}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-medium text-slate-200">{f.termTitle}</div>
                            <div className="text-xs text-slate-400">Due: {f.dueDate}</div>
                            {f.receiptNumber && (
                              <div className="text-[11px] font-mono text-slate-500">
                                {f.receiptNumber} ({f.paymentMethod})
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <div className="font-medium text-slate-200">₹{total.toLocaleString("en-IN")}</div>
                            <div className="text-emerald-400">Paid: ₹{f.amountPaid.toLocaleString("en-IN")}</div>
                          </td>
                          <td className={`px-4 py-3.5 font-semibold ${balance > 0 ? "text-rose-400" : "text-slate-500"}`}>
                            ₹{balance.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
                              {f.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            {balance > 0 ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="1"
                                  max={balance}
                                  value={p.amount}
                                  onChange={(e) =>
                                    setPayDraft((prev) => ({
                                      ...prev,
                                      [f.id]: { ...p, amount: e.target.value },
                                    }))
                                  }
                                  className="w-20 rounded-lg bg-[#1c202a] border border-white/10 px-2 py-1 text-xs text-white"
                                />
                                <select
                                  value={p.method}
                                  onChange={(e) =>
                                    setPayDraft((prev) => ({
                                      ...prev,
                                      [f.id]: { ...p, method: e.target.value },
                                    }))
                                  }
                                  className="rounded-lg bg-[#1c202a] border border-white/10 px-1.5 py-1 text-xs text-white"
                                >
                                  <option value="UPI">UPI</option>
                                  <option value="Card">Card</option>
                                  <option value="Bank Transfer">Bank</option>
                                  <option value="Cash">Cash</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => {
                                    recordFeePayment(f.id, Number(p.amount), p.method);
                                    setToast({ type: "ok", text: `Recorded ₹${p.amount} payment.` });
                                  }}
                                  className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 px-2.5 py-1 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                                >
                                  Pay
                                </button>
                                <button
                                  type="button"
                                  title="Send Fee Reminder SMS"
                                  onClick={async () => {
                                    if (!student?.guardianPhone) {
                                      setToast({ type: "err", text: "No guardian phone on file for this student." });
                                      return;
                                    }
                                    const res = await sendSms({
                                      to: student.guardianPhone,
                                      category: "Fee Reminder",
                                      rollNumber: student.rollNumber,
                                      studentName: student.fullName,
                                      message: `EduPulse Fee Reminder: ₹${balance.toLocaleString("en-IN")} is due for ${student.fullName} (Roll #${student.rollNumber}) — ${f.termTitle}. Due date: ${f.dueDate}.`,
                                    });
                                    setToast(
                                      res.ok
                                        ? { type: "ok", text: `Fee reminder SMS ${res.status} to ${student.guardianPhone}.` }
                                        : { type: "err", text: res.error || "SMS failed." }
                                    );
                                  }}
                                  className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                                >
                                  <MessageSquareText className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-500">Settled</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Create Fee Invoice */}
        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5 h-fit">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <FilePlus2 className="w-4 h-4 text-purple-400" />
            Create Fee Invoice
          </h2>
          <form onSubmit={handleCreateInvoice} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Student Roll Number *</label>
              <input
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                list="feeRolls"
                placeholder="e.g. 2026-10A-01"
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none"
              />
              <datalist id="feeRolls">
                {students.map((s) => (
                  <option key={s.id} value={s.rollNumber}>
                    {s.fullName} ({s.className})
                  </option>
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Term / Fee Title *</label>
              <input
                value={termTitle}
                onChange={(e) => setTermTitle(e.target.value)}
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Tuition (₹)</label>
                <input
                  type="number"
                  value={tuitionAmount}
                  onChange={(e) => setTuitionAmount(e.target.value)}
                  className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Lab (₹)</label>
                <input
                  type="number"
                  value={additionalFees}
                  onChange={(e) => setAdditionalFees(e.target.value)}
                  className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-2.5 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Discount (₹)</label>
                <input
                  type="number"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(e.target.value)}
                  className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-2.5 py-2 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Notes</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional remarks"
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-500/20 hover:opacity-95 transition-opacity cursor-pointer"
            >
              Issue Fee Invoice
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
