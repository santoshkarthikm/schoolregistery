using System.ComponentModel.DataAnnotations;

namespace StudentPortal.Models;

public class Student
{
    public int Id { get; set; }

    [Required, MaxLength(32)]
    public string RollNumber { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, MaxLength(40)]
    public string ClassName { get; set; } = string.Empty;

    [MaxLength(120)]
    public string GuardianName { get; set; } = string.Empty;

    [MaxLength(40)]
    public string GuardianPhone { get; set; } = string.Empty;

    [MaxLength(120)]
    public string Email { get; set; } = string.Empty;

    public DateTime EnrolledOn { get; set; } = DateTime.UtcNow.Date;

    public ICollection<AttendanceRecord> AttendanceRecords { get; set; } = new List<AttendanceRecord>();
    public ICollection<FeeRecord> FeeRecords { get; set; } = new List<FeeRecord>();
    public ICollection<Complaint> Complaints { get; set; } = new List<Complaint>();
}

public enum AttendanceStatus
{
    Present = 1,
    Absent = 2,
    Late = 3,
    Excused = 4
}

public class AttendanceRecord
{
    public int Id { get; set; }

    public int StudentId { get; set; }
    public Student? Student { get; set; }

    public DateOnly Date { get; set; }

    public AttendanceStatus Status { get; set; } = AttendanceStatus.Present;

    [MaxLength(200)]
    public string? Remarks { get; set; }

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public enum FeeStatus
{
    Paid = 1,
    Partial = 2,
    Pending = 3,
    Overdue = 4
}

public class FeeRecord
{
    public int Id { get; set; }

    public int StudentId { get; set; }
    public Student? Student { get; set; }

    [Required, MaxLength(100)]
    public string TermTitle { get; set; } = string.Empty;

    public decimal TuitionAmount { get; set; }
    public decimal AdditionalFees { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal AmountPaid { get; set; }

    public decimal TotalPayable => Math.Max(0, TuitionAmount + AdditionalFees - DiscountAmount);
    public decimal BalanceDue => Math.Max(0, TotalPayable - AmountPaid);

    public DateOnly DueDate { get; set; }
    public DateOnly? LastPaymentDate { get; set; }

    [MaxLength(60)]
    public string? PaymentMethod { get; set; }

    [MaxLength(80)]
    public string? ReceiptNumber { get; set; }

    public FeeStatus Status { get; set; } = FeeStatus.Pending;

    [MaxLength(200)]
    public string? Notes { get; set; }
}

public class DiaryEntry
{
    public int Id { get; set; }

    public DateOnly Date { get; set; } = DateOnly.FromDateTime(DateTime.Today);

    [Required, MaxLength(40)]
    public string ClassName { get; set; } = "All Classes";

    [Required, MaxLength(80)]
    public string Subject { get; set; } = string.Empty;

    [Required, MaxLength(160)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Content { get; set; } = string.Empty;

    [MaxLength(300)]
    public string? Homework { get; set; }

    [MaxLength(80)]
    public string AuthorName { get; set; } = "Class Teacher";

    public bool IsPublished { get; set; } = true;
    public DateTime? PublishedAt { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public enum ComplaintStatus
{
    Open = 1,
    InReview = 2,
    Resolved = 3
}

public class Complaint
{
    public int Id { get; set; }

    public int StudentId { get; set; }
    public Student? Student { get; set; }

    [Required, MaxLength(32)]
    public string RollNumber { get; set; } = string.Empty;

    [Required, MaxLength(120)]
    public string SubmittedBy { get; set; } = string.Empty;

    [Required, MaxLength(160)]
    public string Subject { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [MaxLength(40)]
    public string Category { get; set; } = "General";

    [MaxLength(20)]
    public string Priority { get; set; } = "Medium";

    public ComplaintStatus Status { get; set; } = ComplaintStatus.Open;

    public string? LlmContextSummary { get; set; }
    public string? LlmSuggestedResponse { get; set; }
    public string? LlmActionPlan { get; set; }
    public string? LlmProvider { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? AnalyzedAt { get; set; }
}
