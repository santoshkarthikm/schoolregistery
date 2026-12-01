using Microsoft.EntityFrameworkCore;
using StudentPortal.Models;

namespace StudentPortal.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Student> Students => Set<Student>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
    public DbSet<FeeRecord> FeeRecords => Set<FeeRecord>();
    public DbSet<DiaryEntry> DiaryEntries => Set<DiaryEntry>();
    public DbSet<Complaint> Complaints => Set<Complaint>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Student>(entity =>
        {
            entity.HasIndex(s => s.RollNumber).IsUnique();
        });

        modelBuilder.Entity<AttendanceRecord>(entity =>
        {
            entity.HasIndex(a => new { a.StudentId, a.Date }).IsUnique();
            entity.HasOne(a => a.Student)
                .WithMany(s => s.AttendanceRecords)
                .HasForeignKey(a => a.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<FeeRecord>(entity =>
        {
            entity.Property(f => f.TuitionAmount).HasPrecision(10, 2);
            entity.Property(f => f.AdditionalFees).HasPrecision(10, 2);
            entity.Property(f => f.DiscountAmount).HasPrecision(10, 2);
            entity.Property(f => f.AmountPaid).HasPrecision(10, 2);
            entity.HasOne(f => f.Student)
                .WithMany(s => s.FeeRecords)
                .HasForeignKey(f => f.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Complaint>(entity =>
        {
            entity.HasIndex(c => c.RollNumber);
            entity.HasOne(c => c.Student)
                .WithMany(s => s.Complaints)
                .HasForeignKey(c => c.StudentId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
