import { NextResponse } from "next/server";

interface AnalyzeRequest {
  rollNumber: string;
  fullName: string;
  className: string;
  guardianName: string;
  guardianPhone: string;
  attendancePct: number;
  absentDays: number;
  totalDays: number;
  totalDue: number;
  overdueCount: number;
  latestFeeStatus: string;
  subject: string;
  description: string;
}

export async function POST(request: Request) {
  const input = (await request.json()) as AnalyzeRequest;
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (apiKey) {
    try {
      const prompt = `You are a school administration & student welfare AI assistant. Analyze the following student complaint using the student's roll-number record and return ONLY valid JSON with keys:
"category" (one of: Academic, Attendance, Fee/Billing, Discipline, Facilities, Transport, General),
"priority" (one of: Low, Medium, High, Urgent),
"contextSummary" (2-3 sentences linking the complaint to the student's attendance & fee profile),
"suggestedResponse" (a polite, empathetic, actionable response addressed to the parent/student),
"actionPlan" (2-3 concrete internal steps for staff).

Student Profile:
- Roll Number: ${input.rollNumber}
- Name: ${input.fullName}
- Class: ${input.className}
- Guardian: ${input.guardianName} (${input.guardianPhone})
- Attendance: ${input.attendancePct}% (${input.absentDays} absences out of ${input.totalDays} recorded days)
- Fee Balance Due: ₹${Number(input.totalDue).toFixed(2)} (Overdue items: ${input.overdueCount}, Latest status: ${input.latestFeeStatus})

Complaint:
- Subject: ${input.subject}
- Description: ${input.description}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.3 },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          return NextResponse.json({
            category: parsed.category || "General",
            priority: parsed.priority || "Medium",
            llmContextSummary: parsed.contextSummary || "",
            llmSuggestedResponse: parsed.suggestedResponse || "",
            llmActionPlan: parsed.actionPlan || "",
            llmProvider: `Gemini (${model})`,
          });
        }
      }
    } catch {
      // fall back to local context engine
    }
  }

  const combined = `${input.subject} ${input.description}`.toLowerCase();
  let category = "General";
  if (/fee|tuition|payment|invoice|receipt/.test(combined)) category = "Fee/Billing";
  else if (/absent|attendance|late|leave/.test(combined)) category = "Attendance";
  else if (/grade|homework|exam|teacher|class/.test(combined)) category = "Academic";
  else if (/bus|transport/.test(combined)) category = "Transport";
  else if (/bully|discipline|conduct/.test(combined)) category = "Discipline";
  else if (/lab|water|room|wifi/.test(combined)) category = "Facilities";

  let priority = "Medium";
  if (
    /urgent|bully|harass|medical|safety/.test(combined) ||
    (input.overdueCount > 0 && category === "Fee/Billing") ||
    (input.attendancePct < 75 && (category === "Attendance" || category === "Academic"))
  ) {
    priority = "High";
  } else if (/minor|query|request/.test(combined)) {
    priority = "Low";
  }

  const attendanceNote =
    input.totalDays === 0
      ? "No attendance logs recorded yet."
      : `${input.attendancePct}% attendance (${input.absentDays} absent out of ${input.totalDays} days).`;
  const feeNote =
    input.totalDue > 0
      ? `Pending fee balance of ₹${Number(input.totalDue).toFixed(2)} (status: ${input.latestFeeStatus}).`
      : "All fee dues are currently cleared.";

  const guardian = input.guardianName?.trim() || "Parent/Guardian";

  const llmContextSummary = `Roll #${input.rollNumber} (${input.fullName}, ${input.className}): ${attendanceNote} ${feeNote} Complaint classified under '${category}' with '${priority}' priority.`;
  const llmSuggestedResponse = `Dear ${guardian},\n\nThank you for reaching out regarding ${input.fullName} (Roll #${input.rollNumber}, ${input.className}) concerning "${input.subject}". We have reviewed the student's current record (${input.attendancePct}% attendance, ${input.latestFeeStatus} fee status) and logged this under our ${category} desk (${priority} priority). Our coordinator will follow up within 24 school hours.\n\nWarm regards,\nStudent Administration`;
  const llmActionPlan =
    category === "Fee/Billing"
      ? `1. Verify ledger receipts for Roll #${input.rollNumber} (Current due: ₹${Number(input.totalDue).toFixed(2)}).\n2. Contact ${guardian} at ${input.guardianPhone || "registered number"} with breakdown.\n3. Update fee status or issue installment plan if applicable.`
      : category === "Attendance"
        ? `1. Audit daily register marks for Roll #${input.rollNumber} (${input.absentDays} absences).\n2. Cross-check leave notes with class teacher.\n3. Schedule attendance counseling if rate is below 80%.`
        : `1. Assign ticket to ${input.className} coordinator.\n2. Review recent diary/academic notes for Roll #${input.rollNumber}.\n3. Confirm resolution with ${guardian} and close ticket.`;

  return NextResponse.json({
    category,
    priority,
    llmContextSummary,
    llmSuggestedResponse,
    llmActionPlan,
    llmProvider: "Built-in Context Engine (set GEMINI_API_KEY for live Gemini)",
  });
}
