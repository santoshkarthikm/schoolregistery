export type AttendanceStatus = "Present" | "Absent" | "Late" | "Excused";
export type FeeStatus = "Paid" | "Partial" | "Pending" | "Overdue";
export type ComplaintStatus = "Open" | "InReview" | "Resolved";

export interface Student {
  id: string;
  rollNumber: string;
  fullName: string;
  className: string;
  guardianName: string;
  guardianPhone: string;
  email: string;
}

export interface AttendanceRecord {
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  remarks?: string;
}

export interface FeeRecord {
  id: string;
  studentId: string;
  termTitle: string;
  tuitionAmount: number;
  additionalFees: number;
  discountAmount: number;
  amountPaid: number;
  dueDate: string;
  lastPaymentDate?: string;
  paymentMethod?: string;
  receiptNumber?: string;
  status: FeeStatus;
  notes?: string;
}

export interface DiaryEntry {
  id: string;
  date: string;
  className: string;
  subject: string;
  title: string;
  content: string;
  homework?: string;
  authorName: string;
  isPublished: boolean;
  createdAt: string;
}

export interface Complaint {
  id: string;
  studentId: string;
  rollNumber: string;
  submittedBy: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: ComplaintStatus;
  llmContextSummary: string;
  llmSuggestedResponse: string;
  llmActionPlan: string;
  llmProvider: string;
  createdAt: string;
}

export type SmsCategory = "Attendance" | "Fee Reminder" | "Diary" | "Complaint" | "Custom";

export interface SmsLog {
  id: string;
  to: string;
  rollNumber?: string;
  studentName?: string;
  category: SmsCategory;
  message: string;
  provider: string;
  status: "Sent" | "Simulated" | "Failed";
  sid?: string;
  createdAt: string;
}
