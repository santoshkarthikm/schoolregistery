using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.EntityFrameworkCore;
using StudentPortal.Data;
using StudentPortal.Models;
using StudentPortal.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(options =>
    {
        options.LoginPath = "/Login";
        options.LogoutPath = "/Logout";
        options.AccessDeniedPath = "/Login";
        options.ExpireTimeSpan = TimeSpan.FromHours(12);
    });

builder.Services.AddAuthorization();

builder.Services.AddRazorPages(options =>
{
    options.Conventions.AuthorizeFolder("/");
    options.Conventions.AllowAnonymousToPage("/Login");
    options.Conventions.AllowAnonymousToPage("/Error");
});

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection") ?? "Data Source=student_portal.db"));

builder.Services.AddHttpClient<IComplaintLlmService, GeminiComplaintLlmService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await DbSeeder.SeedAsync(db);
}

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
}

app.UseRouting();
app.UseAuthentication();
app.UseAuthorization();

app.MapStaticAssets();
app.MapRazorPages()
   .WithStaticAssets();

app.MapGet("/api/students/{rollNumber}", async (string rollNumber, AppDbContext db) =>
{
    var student = await db.Students
        .Include(s => s.AttendanceRecords)
        .Include(s => s.FeeRecords)
        .FirstOrDefaultAsync(s => s.RollNumber.ToLower() == rollNumber.Trim().ToLower());

    if (student is null)
    {
        return Results.NotFound(new { message = "No student found with that Roll Number." });
    }

    var totalDays = student.AttendanceRecords.Count;
    var presentDays = student.AttendanceRecords.Count(a => a.Status == AttendanceStatus.Present || a.Status == AttendanceStatus.Late);
    var attendancePct = totalDays > 0 ? Math.Round(presentDays * 100.0 / totalDays, 1) : 100.0;
    var balanceDue = student.FeeRecords.Sum(f => f.BalanceDue);

    return Results.Ok(new
    {
        student.RollNumber,
        student.FullName,
        student.ClassName,
        student.GuardianName,
        student.GuardianPhone,
        attendancePct,
        totalDays,
        absentDays = student.AttendanceRecords.Count(a => a.Status == AttendanceStatus.Absent),
        balanceDue,
        overdueCount = student.FeeRecords.Count(f => f.Status == FeeStatus.Overdue)
    });
}).RequireAuthorization();

app.Run();
