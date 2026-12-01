using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;
using StudentPortal.Data;
using StudentPortal.Models;

namespace StudentPortal.Pages;

public class DiaryModel : PageModel
{
    private readonly AppDbContext _db;

    public DiaryModel(AppDbContext db)
    {
        _db = db;
    }

    [BindProperty(SupportsGet = true)]
    public DateOnly? DateFilter { get; set; }

    [BindProperty(SupportsGet = true)]
    public string? ClassFilter { get; set; }

    public List<DiaryEntry> Entries { get; set; } = new();

    [BindProperty]
    public NewDiaryInput NewEntry { get; set; } = new();

    public class NewDiaryInput
    {
        public DateOnly Date { get; set; } = DateOnly.FromDateTime(DateTime.Today);
        public string ClassName { get; set; } = "Grade 10-A";
        public string Subject { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public string? Homework { get; set; }
        public string AuthorName { get; set; } = "Class Teacher";
        public bool PublishNow { get; set; } = true;
    }

    public async Task OnGetAsync()
    {
        var query = _db.DiaryEntries.AsQueryable();

        if (DateFilter.HasValue)
        {
            query = query.Where(d => d.Date == DateFilter.Value);
        }

        if (!string.IsNullOrWhiteSpace(ClassFilter))
        {
            query = query.Where(d => d.ClassName == ClassFilter || d.ClassName == "All Classes");
        }

        Entries = await query
            .OrderByDescending(d => d.Date)
            .ThenByDescending(d => d.CreatedAt)
            .ToListAsync();
    }

    public async Task<IActionResult> OnPostCreateAsync()
    {
        if (string.IsNullOrWhiteSpace(NewEntry.Subject) || string.IsNullOrWhiteSpace(NewEntry.Title) || string.IsNullOrWhiteSpace(NewEntry.Content))
        {
            TempData["ErrorMessage"] = "Subject, Title, and Content are required for a diary entry.";
            return RedirectToPage();
        }

        var entry = new DiaryEntry
        {
            Date = NewEntry.Date == default ? DateOnly.FromDateTime(DateTime.Today) : NewEntry.Date,
            ClassName = NewEntry.ClassName.Trim(),
            Subject = NewEntry.Subject.Trim(),
            Title = NewEntry.Title.Trim(),
            Content = NewEntry.Content.Trim(),
            Homework = NewEntry.Homework?.Trim(),
            AuthorName = string.IsNullOrWhiteSpace(NewEntry.AuthorName) ? "Class Teacher" : NewEntry.AuthorName.Trim(),
            IsPublished = NewEntry.PublishNow,
            PublishedAt = NewEntry.PublishNow ? DateTime.UtcNow : null,
            CreatedAt = DateTime.UtcNow
        };

        _db.DiaryEntries.Add(entry);
        await _db.SaveChangesAsync();

        TempData["SuccessMessage"] = entry.IsPublished
            ? $"Daily diary '{entry.Title}' published for {entry.ClassName} ({entry.Date:MMM dd})."
            : $"Daily diary '{entry.Title}' saved as draft.";

        return RedirectToPage();
    }

    public async Task<IActionResult> OnPostTogglePublishAsync(int id)
    {
        var entry = await _db.DiaryEntries.FindAsync(id);
        if (entry is not null)
        {
            entry.IsPublished = !entry.IsPublished;
            entry.PublishedAt = entry.IsPublished ? DateTime.UtcNow : null;
            await _db.SaveChangesAsync();
            TempData["SuccessMessage"] = entry.IsPublished ? $"Published '{entry.Title}'." : $"Moved '{entry.Title}' to drafts.";
        }
        return RedirectToPage(new { DateFilter, ClassFilter });
    }

    public async Task<IActionResult> OnPostDeleteAsync(int id)
    {
        var entry = await _db.DiaryEntries.FindAsync(id);
        if (entry is not null)
        {
            _db.DiaryEntries.Remove(entry);
            await _db.SaveChangesAsync();
            TempData["SuccessMessage"] = "Diary entry deleted.";
        }
        return RedirectToPage(new { DateFilter, ClassFilter });
    }
}
