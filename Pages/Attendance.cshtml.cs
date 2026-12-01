using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;
using StudentPortal.Data;
using StudentPortal.Models;

namespace StudentPortal.Pages;

public class AttendanceModel : PageModel
{
    private readonly AppDbContext _db;

    public AttendanceModel(AppDbContext db)
    {
        _db = db;
    }

    [BindProperty(SupportsGet = true)]
    public DateOnly SelectedDate { get; set; } = DateOnly.FromDateTime(DateTime.Today);

    [BindProperty(SupportsGet = true)]
    public string? ClassFilter { get; set; }

    [BindProperty(SupportsGet = true)]
    public string? Search { get; set; }

    public List<string> AvailableClasses { get; set; } = new();

    [BindProperty]
    public List<AttendanceRowInput> Rows { get; set; } = new();

    public int PresentCount { get; set; }
    public int AbsentCount { get; set; }
    public int LateCount { get; set; }
    public int ExcusedCount { get; set; }

    public class AttendanceRowInput
    {
        public int StudentId { get; set; }
        public string RollNumber { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public AttendanceStatus Status { get; set; } = AttendanceStatus.Present;
        public string? Remarks { get; set; }
        public double OverallPercentage { get; set; }
        public decimal PendingFee { get; set; }
    }

    public async Task OnGetAsync()
    {
        if (SelectedDate == default)
        {
            SelectedDate = DateOnly.FromDateTime(DateTime.Today);
        }

        AvailableClasses = await _db.Students
            .Select(s => s.ClassName)
            .Distinct()
            .OrderBy(c => c)
            .ToListAsync();

        var query = _db.Students
            .Include(s => s.AttendanceRecords)
            .Include(s => s.FeeRecords)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(ClassFilter))
        {
            query = query.Where(s => s.ClassName == ClassFilter);
        }

        if (!string.IsNullOrWhiteSpace(Search))
        {
            var term = Search.Trim().ToLower();
            query = query.Where(s => s.RollNumber.ToLower().Contains(term) || s.FullName.ToLower().Contains(term));
        }

        var students = await query
            .OrderBy(s => s.ClassName)
            .ThenBy(s => s.RollNumber)
            .ToListAsync();

        Rows = students.Select(s =>
        {
            var dayRecord = s.AttendanceRecords.FirstOrDefault(a => a.Date == SelectedDate);
            var total = s.AttendanceRecords.Count;
            var present = s.AttendanceRecords.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late);
            var pct = total > 0 ? Math.Round(present * 100.0 / total, 1) : 100.0;

            return new AttendanceRowInput
            {
                StudentId = s.Id,
                RollNumber = s.RollNumber,
                FullName = s.FullName,
                ClassName = s.ClassName,
                Status = dayRecord?.Status ?? AttendanceStatus.Present,
                Remarks = dayRecord?.Remarks,
                OverallPercentage = pct,
                PendingFee = s.FeeRecords.Sum(f => f.BalanceDue)
            };
        }).ToList();

        PresentCount = Rows.Count(r => r.Status == AttendanceStatus.Present);
        AbsentCount = Rows.Count(r => r.Status == AttendanceStatus.Absent);
        LateCount = Rows.Count(r => r.Status == AttendanceStatus.Late);
        ExcusedCount = Rows.Count(r => r.Status == AttendanceStatus.Excused);
    }

    public async Task<IActionResult> OnPostSaveAsync()
    {
        if (Rows.Count == 0)
        {
            return RedirectToPage(new { SelectedDate, ClassFilter, Search });
        }

        var studentIds = Rows.Select(r => r.StudentId).ToList();
        var existing = await _db.AttendanceRecords
            .Where(a => a.Date == SelectedDate && studentIds.Contains(a.StudentId))
            .ToDictionaryAsync(a => a.StudentId);

        foreach (var row in Rows)
        {
            if (existing.TryGetValue(row.StudentId, out var record))
            {
                record.Status = row.Status;
                record.Remarks = row.Remarks?.Trim();
                record.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                _db.AttendanceRecords.Add(new AttendanceRecord
                {
                    StudentId = row.StudentId,
                    Date = SelectedDate,
                    Status = row.Status,
                    Remarks = row.Remarks?.Trim(),
                    UpdatedAt = DateTime.UtcNow
                });
            }
        }

        await _db.SaveChangesAsync();
        TempData["SuccessMessage"] = $"Attendance register saved for {SelectedDate:MMM dd, yyyy} ({Rows.Count} students).";
        return RedirectToPage(new { SelectedDate, ClassFilter, Search });
    }
}
