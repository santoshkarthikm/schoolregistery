using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;
using StudentPortal.Data;
using StudentPortal.Models;

namespace StudentPortal.Pages;

public class FeesModel : PageModel
{
    private readonly AppDbContext _db;

    public FeesModel(AppDbContext db)
    {
        _db = db;
    }

    [BindProperty(SupportsGet = true)]
    public string? StatusFilter { get; set; }

    [BindProperty(SupportsGet = true)]
    public string? Search { get; set; }

    public List<FeeRecord> FeeRecords { get; set; } = new();
    public List<Student> Students { get; set; } = new();

    public decimal TotalBilled { get; set; }
    public decimal TotalCollected { get; set; }
    public decimal TotalOutstanding { get; set; }
    public int OverdueCount { get; set; }

    [BindProperty]
    public NewFeeInput NewFee { get; set; } = new();

    public class NewFeeInput
    {
        public string RollNumber { get; set; } = string.Empty;
        public string TermTitle { get; set; } = "Term 2 Tuition & Lab";
        public decimal TuitionAmount { get; set; } = 1200m;
        public decimal AdditionalFees { get; set; } = 150m;
        public decimal DiscountAmount { get; set; } = 0m;
        public DateOnly DueDate { get; set; } = DateOnly.FromDateTime(DateTime.Today.AddDays(14));
        public string? Notes { get; set; }
    }

    public async Task OnGetAsync()
    {
        Students = await _db.Students.OrderBy(s => s.RollNumber).ToListAsync();

        var allFees = await _db.FeeRecords
            .Include(f => f.Student)
            .OrderByDescending(f => f.DueDate)
            .ToListAsync();

        TotalBilled = allFees.Sum(f => f.TotalPayable);
        TotalCollected = allFees.Sum(f => f.AmountPaid);
        TotalOutstanding = allFees.Sum(f => f.BalanceDue);
        OverdueCount = allFees.Count(f => f.Status == FeeStatus.Overdue);

        IEnumerable<FeeRecord> filtered = allFees;
        if (!string.IsNullOrWhiteSpace(StatusFilter) && Enum.TryParse<FeeStatus>(StatusFilter, out var parsedStatus))
        {
            filtered = filtered.Where(f => f.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(Search))
        {
            var term = Search.Trim().ToLower();
            filtered = filtered.Where(f =>
                (f.Student?.RollNumber.ToLower().Contains(term) ?? false) ||
                (f.Student?.FullName.ToLower().Contains(term) ?? false) ||
                f.TermTitle.ToLower().Contains(term));
        }

        FeeRecords = filtered.ToList();
    }

    public async Task<IActionResult> OnPostAddInvoiceAsync()
    {
        var student = await _db.Students
            .FirstOrDefaultAsync(s => s.RollNumber.ToLower() == NewFee.RollNumber.Trim().ToLower());

        if (student is null)
        {
            TempData["ErrorMessage"] = $"Student with Roll Number '{NewFee.RollNumber}' not found.";
            return RedirectToPage();
        }

        var record = new FeeRecord
        {
            StudentId = student.Id,
            TermTitle = NewFee.TermTitle.Trim(),
            TuitionAmount = NewFee.TuitionAmount,
            AdditionalFees = NewFee.AdditionalFees,
            DiscountAmount = NewFee.DiscountAmount,
            AmountPaid = 0m,
            DueDate = NewFee.DueDate,
            Status = NewFee.DueDate < DateOnly.FromDateTime(DateTime.Today) ? FeeStatus.Overdue : FeeStatus.Pending,
            Notes = NewFee.Notes?.Trim()
        };

        _db.FeeRecords.Add(record);
        await _db.SaveChangesAsync();

        TempData["SuccessMessage"] = $"Fee invoice created for {student.FullName} (Roll #{student.RollNumber}).";
        return RedirectToPage();
    }

    public async Task<IActionResult> OnPostRecordPaymentAsync(int feeId, decimal paymentAmount, string paymentMethod)
    {
        var fee = await _db.FeeRecords.Include(f => f.Student).FirstOrDefaultAsync(f => f.Id == feeId);
        if (fee is null)
        {
            TempData["ErrorMessage"] = "Fee record not found.";
            return RedirectToPage();
        }

        if (paymentAmount <= 0)
        {
            TempData["ErrorMessage"] = "Payment amount must be greater than zero.";
            return RedirectToPage();
        }

        fee.AmountPaid += paymentAmount;
        fee.LastPaymentDate = DateOnly.FromDateTime(DateTime.Today);
        fee.PaymentMethod = string.IsNullOrWhiteSpace(paymentMethod) ? "UPI" : paymentMethod;
        fee.ReceiptNumber = $"RCP-{DateTime.UtcNow:yyyyMMdd}-{fee.Id:D3}";

        if (fee.BalanceDue <= 0)
        {
            fee.AmountPaid = fee.TotalPayable;
            fee.Status = FeeStatus.Paid;
        }
        else
        {
            fee.Status = FeeStatus.Partial;
        }

        await _db.SaveChangesAsync();
        TempData["SuccessMessage"] = $"Recorded ₹{paymentAmount:N2} payment for {fee.Student?.FullName} (Receipt: {fee.ReceiptNumber}).";
        return RedirectToPage(new { StatusFilter, Search });
    }
}
