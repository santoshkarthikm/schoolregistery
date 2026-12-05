"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AttendanceRecord,
  AttendanceStatus,
  Complaint,
  ComplaintStatus,
  DiaryEntry,
  FeeRecord,
  FeeStatus,
  SmsCategory,
  SmsLog,
  Student,
} from "./types";

interface PortalData {
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeeRecord[];
  diary: DiaryEntry[];
  complaints: Complaint[];
  smsLogs: SmsLog[];
}

const EMPTY_DATA: PortalData = {
  students: [],
  attendance: [],
  fees: [],
  diary: [],
  complaints: [],
  smsLogs: [],
};

const STORAGE_KEY = "edupulse_portal_v1";

interface PortalContextValue extends PortalData {
  hydrated: boolean;
  addStudent: (s: Omit<Student, "id">) => { ok: boolean; error?: string };
  saveAttendance: (
    date: string,
    updates: { studentId: string; status: AttendanceStatus; remarks?: string }[]
  ) => void;
  addFeeInvoice: (input: {
    rollNumber: string;
    termTitle: string;
    tuitionAmount: number;
    additionalFees: number;
    discountAmount: number;
    dueDate: string;
    notes?: string;
  }) => { ok: boolean; error?: string };
  recordFeePayment: (feeId: string, amount: number, method: string) => void;
  addDiaryEntry: (entry: Omit<DiaryEntry, "id" | "createdAt">) => void;
  toggleDiaryPublish: (id: string) => void;
  deleteDiaryEntry: (id: string) => void;
  addComplaint: (c: Omit<Complaint, "id" | "createdAt">) => void;
  updateComplaintAnalysis: (
    id: string,
    analysis: Pick<
      Complaint,
      | "category"
      | "priority"
      | "llmContextSummary"
      | "llmSuggestedResponse"
      | "llmActionPlan"
      | "llmProvider"
    >
  ) => void;
  updateComplaintStatus: (id: string, status: ComplaintStatus) => void;
  sendSms: (input: {
    to: string;
    message: string;
    category: SmsCategory;
    rollNumber?: string;
    studentName?: string;
  }) => Promise<{ ok: boolean; status: string; provider: string; error?: string }>;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PortalData>(EMPTY_DATA);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setData({ ...EMPTY_DATA, ...JSON.parse(raw) });
      }
    } catch {
      // ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  const persist = (updater: (prev: PortalData) => PortalData) => {
    setData((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const addStudent = (input: Omit<Student, "id">) => {
    const roll = input.rollNumber.trim().toUpperCase();
    if (!roll || !input.fullName.trim()) {
      return { ok: false, error: "Roll Number and Full Name are required." };
    }
    if (data.students.some((s) => s.rollNumber.toUpperCase() === roll)) {
      return { ok: false, error: `Roll Number '${roll}' already exists.` };
    }
    const student: Student = {
      ...input,
      id: crypto.randomUUID(),
      rollNumber: roll,
      fullName: input.fullName.trim(),
    };
    persist((prev) => ({ ...prev, students: [...prev.students, student] }));
    return { ok: true };
  };

  const saveAttendance = (
    date: string,
    updates: { studentId: string; status: AttendanceStatus; remarks?: string }[]
  ) => {
    persist((prev) => {
      const remaining = prev.attendance.filter(
        (a) => !(a.date === date && updates.some((u) => u.studentId === a.studentId))
      );
      const nextRecords: AttendanceRecord[] = updates.map((u) => ({
        studentId: u.studentId,
        date,
        status: u.status,
        remarks: u.remarks?.trim(),
      }));
      return { ...prev, attendance: [...remaining, ...nextRecords] };
    });
  };

  const addFeeInvoice = (input: {
    rollNumber: string;
    termTitle: string;
    tuitionAmount: number;
    additionalFees: number;
    discountAmount: number;
    dueDate: string;
    notes?: string;
  }) => {
    const student = data.students.find(
      (s) => s.rollNumber.toLowerCase() === input.rollNumber.trim().toLowerCase()
    );
    if (!student) {
      return { ok: false, error: `Student with Roll Number '${input.rollNumber}' not found.` };
    }
    const today = new Date().toISOString().slice(0, 10);
    const status: FeeStatus = input.dueDate < today ? "Overdue" : "Pending";
    const record: FeeRecord = {
      id: crypto.randomUUID(),
      studentId: student.id,
      termTitle: input.termTitle.trim(),
      tuitionAmount: Number(input.tuitionAmount) || 0,
      additionalFees: Number(input.additionalFees) || 0,
      discountAmount: Number(input.discountAmount) || 0,
      amountPaid: 0,
      dueDate: input.dueDate,
      status,
      notes: input.notes?.trim(),
    };
    persist((prev) => ({ ...prev, fees: [record, ...prev.fees] }));
    return { ok: true };
  };

  const recordFeePayment = (feeId: string, amount: number, method: string) => {
    if (amount <= 0) return;
    persist((prev) => ({
      ...prev,
      fees: prev.fees.map((f) => {
        if (f.id !== feeId) return f;
        const total = Math.max(0, f.tuitionAmount + f.additionalFees - f.discountAmount);
        const paid = Math.min(total, f.amountPaid + amount);
        const status: FeeStatus = paid >= total ? "Paid" : "Partial";
        return {
          ...f,
          amountPaid: paid,
          status,
          paymentMethod: method || "UPI",
          lastPaymentDate: new Date().toISOString().slice(0, 10),
          receiptNumber: `RCP-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${f.id.slice(0, 4).toUpperCase()}`,
        };
      }),
    }));
  };

  const addDiaryEntry = (entry: Omit<DiaryEntry, "id" | "createdAt">) => {
    const created: DiaryEntry = {
      ...entry,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    persist((prev) => ({ ...prev, diary: [created, ...prev.diary] }));
  };

  const toggleDiaryPublish = (id: string) => {
    persist((prev) => ({
      ...prev,
      diary: prev.diary.map((d) => (d.id === id ? { ...d, isPublished: !d.isPublished } : d)),
    }));
  };

  const deleteDiaryEntry = (id: string) => {
    persist((prev) => ({ ...prev, diary: prev.diary.filter((d) => d.id !== id) }));
  };

  const addComplaint = (c: Omit<Complaint, "id" | "createdAt">) => {
    const created: Complaint = {
      ...c,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    persist((prev) => ({ ...prev, complaints: [created, ...prev.complaints] }));
  };

  const updateComplaintAnalysis = (
    id: string,
    analysis: Pick<
      Complaint,
      | "category"
      | "priority"
      | "llmContextSummary"
      | "llmSuggestedResponse"
      | "llmActionPlan"
      | "llmProvider"
    >
  ) => {
    persist((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => (c.id === id ? { ...c, ...analysis } : c)),
    }));
  };

  const updateComplaintStatus = (id: string, status: ComplaintStatus) => {
    persist((prev) => ({
      ...prev,
      complaints: prev.complaints.map((c) => (c.id === id ? { ...c, status } : c)),
    }));
  };

  const sendSms = async (input: {
    to: string;
    message: string;
    category: SmsCategory;
    rollNumber?: string;
    studentName?: string;
  }) => {
    try {
      const res = await fetch("/api/sms/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await res.json();
      const log: SmsLog = {
        id: crypto.randomUUID(),
        to: input.to.trim(),
        rollNumber: input.rollNumber,
        studentName: input.studentName,
        category: input.category,
        message: input.message.trim(),
        provider: json.provider || "SMS",
        status: json.ok ? json.status : "Failed",
        sid: json.sid,
        createdAt: new Date().toISOString(),
      };
      persist((prev) => ({ ...prev, smsLogs: [log, ...(prev.smsLogs ?? [])] }));
      return {
        ok: Boolean(json.ok),
        status: log.status,
        provider: log.provider,
        error: json.error,
      };
    } catch {
      return { ok: false, status: "Failed", provider: "Network", error: "Network error" };
    }
  };

  return (
    <PortalContext.Provider
      value={{
        ...data,
        hydrated,
        addStudent,
        saveAttendance,
        addFeeInvoice,
        recordFeePayment,
        addDiaryEntry,
        toggleDiaryPublish,
        deleteDiaryEntry,
        addComplaint,
        updateComplaintAnalysis,
        updateComplaintStatus,
        sendSms,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error("usePortal must be used within PortalProvider");
  return ctx;
}

export function feeTotalPayable(f: FeeRecord) {
  return Math.max(0, f.tuitionAmount + f.additionalFees - f.discountAmount);
}

export function feeBalanceDue(f: FeeRecord) {
  return Math.max(0, feeTotalPayable(f) - f.amountPaid);
}
