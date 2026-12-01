using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using StudentPortal.Models;

namespace StudentPortal.Services;

public record ComplaintAnalysisResult(
    string Category,
    string Priority,
    string ContextSummary,
    string SuggestedResponse,
    string ActionPlan,
    string Provider);

public interface IComplaintLlmService
{
    Task<ComplaintAnalysisResult> AnalyzeComplaintAsync(
        Student student,
        IReadOnlyList<AttendanceRecord> attendanceRecords,
        IReadOnlyList<FeeRecord> feeRecords,
        string complaintSubject,
        string complaintDescription,
        CancellationToken cancellationToken = default);
}

public class GeminiComplaintLlmService : IComplaintLlmService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly ILogger<GeminiComplaintLlmService> _logger;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public GeminiComplaintLlmService(
        HttpClient httpClient,
        IConfiguration configuration,
        ILogger<GeminiComplaintLlmService> logger)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<ComplaintAnalysisResult> AnalyzeComplaintAsync(
        Student student,
        IReadOnlyList<AttendanceRecord> attendanceRecords,
        IReadOnlyList<FeeRecord> feeRecords,
        string complaintSubject,
        string complaintDescription,
        CancellationToken cancellationToken = default)
    {
        var totalDays = attendanceRecords.Count;
        var presentDays = attendanceRecords.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late);
        var absentDays = attendanceRecords.Count(a => a.Status == AttendanceStatus.Absent);
        var attendancePct = totalDays > 0 ? Math.Round(presentDays * 100.0 / totalDays, 1) : 100.0;

        var totalDue = feeRecords.Sum(f => f.BalanceDue);
        var overdueCount = feeRecords.Count(f => f.Status == FeeStatus.Overdue);
        var latestFeeStatus = feeRecords.OrderByDescending(f => f.DueDate).FirstOrDefault()?.Status.ToString() ?? "No Records";

        var apiKey = _configuration["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
        {
            apiKey = Environment.GetEnvironmentVariable("GEMINI_API_KEY");
        }

        if (!string.IsNullOrWhiteSpace(apiKey))
        {
            try
            {
                var geminiResult = await CallGeminiAsync(
                    apiKey,
                    student,
                    attendancePct,
                    absentDays,
                    totalDays,
                    totalDue,
                    overdueCount,
                    latestFeeStatus,
                    complaintSubject,
                    complaintDescription,
                    cancellationToken);

                if (geminiResult is not null)
                {
                    return geminiResult;
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Gemini API call failed; falling back to local rule-based LLM assistant.");
            }
        }

        return BuildLocalContextAwareAnalysis(
            student,
            attendancePct,
            absentDays,
            totalDays,
            totalDue,
            overdueCount,
            latestFeeStatus,
            complaintSubject,
            complaintDescription);
    }

    private async Task<ComplaintAnalysisResult?> CallGeminiAsync(
        string apiKey,
        Student student,
        double attendancePct,
        int absentDays,
        int totalDays,
        decimal totalDue,
        int overdueCount,
        string latestFeeStatus,
        string complaintSubject,
        string complaintDescription,
        CancellationToken cancellationToken)
    {
        var model = _configuration["Gemini:Model"] ?? "gemini-2.5-flash";
        var endpoint = $"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={Uri.EscapeDataString(apiKey)}";

        var prompt = $$"""
You are a school administration & student welfare AI assistant. Analyze the following student complaint using the student's roll-number record and return ONLY valid JSON with keys:
"category" (one of: Academic, Attendance, Fee/Billing, Discipline, Facilities, Transport, General),
"priority" (one of: Low, Medium, High, Urgent),
"contextSummary" (2-3 sentences linking the complaint to the student's attendance & fee profile),
"suggestedResponse" (a polite, empathetic, actionable response addressed to the parent/student),
"actionPlan" (2-3 concrete internal steps for staff).

Student Profile:
- Roll Number: {{student.RollNumber}}
- Name: {{student.FullName}}
- Class: {{student.ClassName}}
- Guardian: {{student.GuardianName}} ({{student.GuardianPhone}})
- Attendance: {{attendancePct}}% ({{absentDays}} absences out of {{totalDays}} recorded days)
- Fee Balance Due: ₹{{totalDue:F2}} (Overdue items: {{overdueCount}}, Latest status: {{latestFeeStatus}})

Complaint:
- Subject: {{complaintSubject}}
- Description: {{complaintDescription}}
""";

        var payload = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[] { new { text = prompt } }
                }
            },
            generationConfig = new
            {
                responseMimeType = "application/json",
                temperature = 0.3
            }
        };

        using var response = await _httpClient.PostAsJsonAsync(endpoint, payload, cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            return null;
        }

        var raw = await response.Content.ReadFromJsonAsync<GeminiResponse>(JsonOptions, cancellationToken);
        var text = raw?.Candidates?.FirstOrDefault()?.Content?.Parts?.FirstOrDefault()?.Text;
        if (string.IsNullOrWhiteSpace(text))
        {
            return null;
        }

        var parsed = JsonSerializer.Deserialize<GeminiComplaintJson>(text, JsonOptions);
        if (parsed is null)
        {
            return null;
        }

        return new ComplaintAnalysisResult(
            string.IsNullOrWhiteSpace(parsed.Category) ? "General" : parsed.Category,
            string.IsNullOrWhiteSpace(parsed.Priority) ? "Medium" : parsed.Priority,
            parsed.ContextSummary ?? string.Empty,
            parsed.SuggestedResponse ?? string.Empty,
            parsed.ActionPlan ?? string.Empty,
            $"Gemini ({model})");
    }

    private static ComplaintAnalysisResult BuildLocalContextAwareAnalysis(
        Student student,
        double attendancePct,
        int absentDays,
        int totalDays,
        decimal totalDue,
        int overdueCount,
        string latestFeeStatus,
        string complaintSubject,
        string complaintDescription)
    {
        var combined = $"{complaintSubject} {complaintDescription}".ToLowerInvariant();

        string category = "General";
        if (combined.Contains("fee") || combined.Contains("tuition") || combined.Contains("payment") || combined.Contains("invoice") || combined.Contains("receipt"))
            category = "Fee/Billing";
        else if (combined.Contains("absent") || combined.Contains("attendance") || combined.Contains("late") || combined.Contains("leave"))
            category = "Attendance";
        else if (combined.Contains("grade") || combined.Contains("homework") || combined.Contains("exam") || combined.Contains("teacher") || combined.Contains("class"))
            category = "Academic";
        else if (combined.Contains("bus") || combined.Contains("transport"))
            category = "Transport";
        else if (combined.Contains("bully") || combined.Contains("discipline") || combined.Contains("conduct"))
            category = "Discipline";
        else if (combined.Contains("lab") || combined.Contains("water") || combined.Contains("room") || combined.Contains("wifi"))
            category = "Facilities";

        string priority = "Medium";
        if (combined.Contains("urgent") || combined.Contains("bully") || combined.Contains("harass") || combined.Contains("medical") || combined.Contains("safety") || overdueCount > 0 && category == "Fee/Billing")
            priority = "High";
        else if (attendancePct < 75 && category is "Attendance" or "Academic")
            priority = "High";
        else if (combined.Contains("minor") || combined.Contains("query") || combined.Contains("request"))
            priority = "Low";

        var attendanceNote = totalDays == 0
            ? "No attendance logs recorded yet."
            : $"{attendancePct}% attendance ({absentDays} absent out of {totalDays} days).";

        var feeNote = totalDue > 0
            ? $"Pending fee balance of ₹{totalDue:F2} (status: {latestFeeStatus})."
            : "All fee dues are currently cleared.";

        var contextSummary =
            $"Roll #{student.RollNumber} ({student.FullName}, {student.ClassName}): {attendanceNote} {feeNote} " +
            $"Complaint classified under '{category}' with '{priority}' priority based on student standing and issue severity.";

        var guardianGreeting = string.IsNullOrWhiteSpace(student.GuardianName) ? "Parent/Guardian" : student.GuardianName;
        var suggestedResponse =
            $"Dear {guardianGreeting},\n\n" +
            $"Thank you for reaching out regarding {student.FullName} (Roll #{student.RollNumber}, {student.ClassName}) concerning \"{complaintSubject}\". " +
            $"We have reviewed the student's current record ({attendancePct}% attendance, {latestFeeStatus} fee status) and logged this under our {category} desk ({priority} priority). " +
            $"Our coordinator will follow up with a concrete update within 24 school hours.\n\nWarm regards,\nStudent Administration";

        var actionPlan = category switch
        {
            "Fee/Billing" => $"1. Verify ledger receipts for Roll #{student.RollNumber} (Current due: ₹{totalDue:F2}).\n2. Contact {guardianGreeting} at {student.GuardianPhone} with breakdown.\n3. Update fee status or issue installment plan if applicable.",
            "Attendance" => $"1. Audit daily register marks for Roll #{student.RollNumber} ({absentDays} absences).\n2. Cross-check medical/leave notes with class teacher.\n3. Schedule attendance counseling if rate is below 80%.",
            _ => $"1. Assign ticket to {student.ClassName} coordinator.\n2. Review student's recent diary/academic notes for Roll #{student.RollNumber}.\n3. Confirm resolution with {guardianGreeting} and close ticket."
        };

        return new ComplaintAnalysisResult(
            category,
            priority,
            contextSummary,
            suggestedResponse,
            actionPlan,
            "Built-in Context Engine (set GEMINI_API_KEY for live Gemini)");
    }

    private sealed class GeminiResponse
    {
        public List<GeminiCandidate>? Candidates { get; set; }
    }

    private sealed class GeminiCandidate
    {
        public GeminiContent? Content { get; set; }
    }

    private sealed class GeminiContent
    {
        public List<GeminiPart>? Parts { get; set; }
    }

    private sealed class GeminiPart
    {
        public string? Text { get; set; }
    }

    private sealed class GeminiComplaintJson
    {
        [JsonPropertyName("category")]
        public string? Category { get; set; }

        [JsonPropertyName("priority")]
        public string? Priority { get; set; }

        [JsonPropertyName("contextSummary")]
        public string? ContextSummary { get; set; }

        [JsonPropertyName("suggestedResponse")]
        public string? SuggestedResponse { get; set; }

        [JsonPropertyName("actionPlan")]
        public string? ActionPlan { get; set; }
    }
}
