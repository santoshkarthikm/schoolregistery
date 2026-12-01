using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;
using StudentPortal.Data;
using StudentPortal.Models;

namespace StudentPortal.Pages;

public class IndexModel : PageModel
{
    private readonly AppDbContext _db;

    public IndexModel(AppDbContext db)
    {
        _db = db;
    }

    public int TotalStudents { get; set; }
    public int PresentToday { get; set; }
    public int AbsentToday { get; set; }
    public double AttendanceRateToday { get; set; }
    public decimal TotalFeesCollected { get; set; }
    public decimal TotalFeesPending { get; set; }
    public decimal TotalFeesBilled { get; set; }
    public int FeeCollectionPercent { get; set; }
    public int OverdueCount { get; set; }
    public int OpenComplaintsCount { get; set; }

    public List<StudentSummaryRow> StudentSummaries { get; set; } = new();
    public List<DiaryEntry> RecentDiaryEntries { get; set; } = new();
    public List<Complaint> RecentComplaints { get; set; } = new();

    public class StudentSummaryRow
    {
        public string RollNumber { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string ClassName { get; set; } = string.Empty;
        public double AttendancePct { get; set; }
        public decimal BalanceDue { get; set; }
    }

    [BindProperty]
    public NewStudentInput NewStudent { get; set; } = new();

    public class NewStudentInput
    {
        public string RollNumber { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string ClassName { get; set; } = "Grade 10-A";
        public string GuardianName { get; set; } = string.Empty;
        public string GuardianPhone { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
    }

    public async Task OnGetAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.Today);

        var students = await _db.Students
            .Include(s => s.AttendanceRecords)
            .Include(s => s.FeeRecords)
            .OrderBy(s => s.RollNumber)
            .ToListAsync();

        TotalStudents = students.Count;

        var todayAttendance = students
            .SelectMany(s => s.AttendanceRecords)
            .Where(a => a.Date == today)
            .ToList();

        PresentToday = todayAttendance.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late);
        AbsentToday = todayAttendance.Count(a => a.Status == AttendanceStatus.Absent);
        AttendanceRateToday = todayAttendance.Count > 0
            ? Math.Round(PresentToday * 100.0 / todayAttendance.Count, 1)
            : 0;

        var fees = students.SelectMany(s => s.FeeRecords).ToList();
        TotalFeesCollected = fees.Sum(f => f.AmountPaid);
        TotalFeesPending = fees.Sum(f => f.BalanceDue);
        TotalFeesBilled = fees.Sum(f => f.TotalPayable);
        FeeCollectionPercent = TotalFeesBilled > 0
            ? (int)Math.Round(TotalFeesCollected * 100m / TotalFeesBilled)
            : 100;
        OverdueCount = fees.Count(f => f.Status == FeeStatus.Overdue);

        StudentSummaries = students.Take(5).Select(s =>
        {
            var total = s.AttendanceRecords.Count;
            var present = s.AttendanceRecords.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late);
            return new StudentSummaryRow
            {
                RollNumber = s.RollNumber,
                FullName = s.FullName,
                ClassName = s.ClassName,
                AttendancePct = total > 0 ? Math.Round(present * 100.0 / total, 0) : 100,
                BalanceDue = s.FeeRecords.Sum(f => f.BalanceDue)
            };
        }).ToList();

        OpenComplaintsCount = await _db.Complaints.CountAsync(c => c.Status != ComplaintStatus.Resolved);

        RecentDiaryEntries = await _db.DiaryEntries
            .Where(d => d.IsPublished)
            .OrderByDescending(d => d.Date)
            .ThenByDescending(d => d.PublishedAt)
            .Take(3)
            .ToListAsync();

        RecentComplaints = await _db.Complaints
            .Include(c => c.Student)
            .OrderByDescending(c => c.CreatedAt)
            .Take(3)
            .ToListAsync();
    }

    public async Task<IActionResult> OnPostAddStudentAsync()
    {
        if (string.IsNullOrWhiteSpace(NewStudent.RollNumber) || string.IsNullOrWhiteSpace(NewStudent.FullName))
        {
            TempData["ErrorMessage"] = "Roll Number and Full Name are required.";
            return RedirectToPage();
        }

        var normalizedRoll = NewStudent.RollNumber.Trim().ToUpperInvariant();
        if (await _db.Students.AnyAsync(s => s.RollNumber.ToUpper() == normalizedRoll))
        {
            TempData["ErrorMessage"] = $"Roll Number '{normalizedRoll}' already exists.";
            return RedirectToPage();
        }

        var student = new Student
        {
            RollNumber = normalizedRoll,
            FullName = NewStudent.FullName.Trim(),
            ClassName = NewStudent.ClassName.Trim(),
            GuardianName = NewStudent.GuardianName.Trim(),
            GuardianPhone = NewStudent.GuardianPhone.Trim(),
            Email = NewStudent.Email.Trim()
        };

        _db.Students.Add(student);
        await _db.SaveChangesAsync();

        TempData["SuccessMessage"] = $"Student {student.FullName} (Roll #{student.RollNumber}) enrolled.";
        return RedirectToPage();
    }
}
