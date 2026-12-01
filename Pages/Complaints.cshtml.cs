using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;
using StudentPortal.Data;
using StudentPortal.Models;
using StudentPortal.Services;

namespace StudentPortal.Pages;

public class ComplaintsModel : PageModel
{
    private readonly AppDbContext _db;
    private readonly IComplaintLlmService _llm;

    public ComplaintsModel(AppDbContext db, IComplaintLlmService llm)
    {
        _db = db;
        _llm = llm;
    }

    [BindProperty(SupportsGet = true)]
    public string? RollFilter { get; set; }

    public List<Complaint> Complaints { get; set; } = new();
    public List<Student> Students { get; set; } = new();

    [BindProperty]
    public NewComplaintInput NewComplaint { get; set; } = new();

    public class NewComplaintInput
    {
        public string RollNumber { get; set; } = string.Empty;
        public string SubmittedBy { get; set; } = string.Empty;
        public string Subject { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
    }

    public async Task OnGetAsync()
    {
        Students = await _db.Students.OrderBy(s => s.RollNumber).ToListAsync();

        var query = _db.Complaints
            .Include(c => c.Student)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(RollFilter))
        {
            var term = RollFilter.Trim().ToLower();
            query = query.Where(c => c.RollNumber.ToLower().Contains(term));
        }

        Complaints = await query
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();
    }

    public async Task<IActionResult> OnPostCreateAsync(CancellationToken cancellationToken)
    {
        var roll = NewComplaint.RollNumber?.Trim() ?? string.Empty;
        var student = await _db.Students
            .Include(s => s.AttendanceRecords)
            .Include(s => s.FeeRecords)
            .FirstOrDefaultAsync(s => s.RollNumber.ToLower() == roll.ToLower(), cancellationToken);

        if (student is null)
        {
            TempData["ErrorMessage"] = $"No student found with Roll Number '{roll}'. Please check the roll number.";
            return RedirectToPage();
        }

        if (string.IsNullOrWhiteSpace(NewComplaint.Subject) || string.IsNullOrWhiteSpace(NewComplaint.Description))
        {
            TempData["ErrorMessage"] = "Subject and Description are required.";
            return RedirectToPage();
        }

        var analysis = await _llm.AnalyzeComplaintAsync(
            student,
            student.AttendanceRecords.ToList(),
            student.FeeRecords.ToList(),
            NewComplaint.Subject.Trim(),
            NewComplaint.Description.Trim(),
            cancellationToken);

        var complaint = new Complaint
        {
            StudentId = student.Id,
            RollNumber = student.RollNumber,
            SubmittedBy = string.IsNullOrWhiteSpace(NewComplaint.SubmittedBy)
                ? (string.IsNullOrWhiteSpace(student.GuardianName) ? student.FullName : $"{student.GuardianName} (Parent)")
                : NewComplaint.SubmittedBy.Trim(),
            Subject = NewComplaint.Subject.Trim(),
            Description = NewComplaint.Description.Trim(),
            Category = analysis.Category,
            Priority = analysis.Priority,
            Status = ComplaintStatus.Open,
            LlmContextSummary = analysis.ContextSummary,
            LlmSuggestedResponse = analysis.SuggestedResponse,
            LlmActionPlan = analysis.ActionPlan,
            LlmProvider = analysis.Provider,
            CreatedAt = DateTime.UtcNow,
            AnalyzedAt = DateTime.UtcNow
        };

        _db.Complaints.Add(complaint);
        await _db.SaveChangesAsync(cancellationToken);

        TempData["SuccessMessage"] = $"Complaint logged & analyzed by LLM for Roll #{student.RollNumber} ({analysis.Category} / {analysis.Priority} Priority).";
        return RedirectToPage();
    }

    public async Task<IActionResult> OnPostAnalyzeAsync(int id, CancellationToken cancellationToken)
    {
        var complaint = await _db.Complaints
            .Include(c => c.Student!)
                .ThenInclude(s => s.AttendanceRecords)
            .Include(c => c.Student!)
                .ThenInclude(s => s.FeeRecords)
            .FirstOrDefaultAsync(c => c.Id == id, cancellationToken);

        if (complaint?.Student is null)
        {
            TempData["ErrorMessage"] = "Complaint or student record not found.";
            return RedirectToPage();
        }

        var analysis = await _llm.AnalyzeComplaintAsync(
            complaint.Student,
            complaint.Student.AttendanceRecords.ToList(),
            complaint.Student.FeeRecords.ToList(),
            complaint.Subject,
            complaint.Description,
            cancellationToken);

        complaint.Category = analysis.Category;
        complaint.Priority = analysis.Priority;
        complaint.LlmContextSummary = analysis.ContextSummary;
        complaint.LlmSuggestedResponse = analysis.SuggestedResponse;
        complaint.LlmActionPlan = analysis.ActionPlan;
        complaint.LlmProvider = analysis.Provider;
        complaint.AnalyzedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);
        TempData["SuccessMessage"] = $"Re-analyzed complaint #{complaint.Id} for Roll #{complaint.RollNumber} using {analysis.Provider}.";
        return RedirectToPage(new { RollFilter });
    }

    public async Task<IActionResult> OnPostUpdateStatusAsync(int id, ComplaintStatus status)
    {
        var complaint = await _db.Complaints.FindAsync(id);
        if (complaint is not null)
        {
            complaint.Status = status;
            await _db.SaveChangesAsync();
            TempData["SuccessMessage"] = $"Complaint #{id} marked as {status}.";
        }
        return RedirectToPage(new { RollFilter });
    }
}
