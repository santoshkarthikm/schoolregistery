"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { usePortal } from "@/lib/store";
import { CheckCircle2, PenSquare } from "lucide-react";

export default function DiaryPage() {
  const { diary, addDiaryEntry, toggleDiaryPublish, deleteDiaryEntry } = usePortal();

  const [dateFilter, setDateFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [toast, setToast] = useState("");

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [className, setClassName] = useState("Grade 10-A");
  const [subject, setSubject] = useState("");
  const [authorName, setAuthorName] = useState("Class Teacher");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [homework, setHomework] = useState("");
  const [publishNow, setPublishNow] = useState(true);

  const filtered = useMemo(() => {
    return diary.filter((d) => {
      if (dateFilter && d.date !== dateFilter) return false;
      if (classFilter && d.className !== classFilter && d.className !== "All Classes") return false;
      return true;
    });
  }, [diary, dateFilter, classFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    addDiaryEntry({
      date,
      className,
      subject: subject.trim(),
      authorName: authorName.trim() || "Class Teacher",
      title: title.trim(),
      content: content.trim(),
      homework: homework.trim() || undefined,
      isPublished: publishNow,
    });
    setToast(publishNow ? `Published '${title}' for ${className}.` : `Saved '${title}' as draft.`);
    setSubject("");
    setTitle("");
    setContent("");
    setHomework("");
    setTimeout(() => setToast(""), 3500);
  };

  return (
    <AppShell title="Daily Diary Publisher">
      {toast && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-4">
          <div className="rounded-2xl bg-[#161920] border border-white/10 p-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Filter by Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Class</label>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white"
              >
                <option value="">All Classes</option>
                <option value="Grade 10-A">Grade 10-A</option>
                <option value="Grade 10-B">Grade 10-B</option>
                <option value="Grade 11-A">Grade 11-A</option>
                <option value="Grade 12-A">Grade 12-A</option>
              </select>
            </div>
            {(dateFilter || classFilter) && (
              <button
                type="button"
                onClick={() => {
                  setDateFilter("");
                  setClassFilter("");
                }}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/5"
              >
                Reset
              </button>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-[#161920] border border-white/10 p-10 text-center text-sm text-slate-400">
              No diary entries found. Publish a daily diary entry using the form on the right.
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((entry) => (
                <div key={entry.id} className="rounded-2xl bg-[#161920] border border-white/10 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-purple-500/15 px-2.5 py-0.5 text-xs font-semibold text-purple-300">
                        {entry.className}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                        {entry.subject}
                      </span>
                      {entry.isPublished ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                          Draft
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">{entry.date}</div>
                  </div>

                  <h3 className="mt-3 text-base font-semibold text-white">{entry.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                    {entry.content}
                  </p>

                  {entry.homework && (
                    <div className="mt-3 rounded-xl bg-amber-500/10 border border-amber-500/20 px-3.5 py-2.5 text-xs text-amber-200">
                      <span className="font-semibold">Homework / Action:</span> {entry.homework}
                    </div>
                  )}

                  <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      By <strong className="text-slate-200">{entry.authorName}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleDiaryPublish(entry.id)}
                        className="rounded-lg border border-white/15 px-2.5 py-1 font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        {entry.isPublished ? "Unpublish" : "Publish Now"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDiaryEntry(entry.id)}
                        className="rounded-lg border border-rose-500/30 px-2.5 py-1 font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#161920] border border-white/10 p-5 h-fit">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <PenSquare className="w-4 h-4 text-purple-400" />
            New Daily Diary Entry
          </h2>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Class</label>
                <select
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white"
                >
                  <option value="All Classes">All Classes</option>
                  <option value="Grade 10-A">Grade 10-A</option>
                  <option value="Grade 10-B">Grade 10-B</option>
                  <option value="Grade 11-A">Grade 11-A</option>
                  <option value="Grade 12-A">Grade 12-A</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Subject *</label>
                <input
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Mathematics"
                  required
                  className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Author</label>
                <input
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Teacher name"
                  className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Title *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Topic covered today"
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Daily Summary *</label>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Classwork details, key takeaways..."
                required
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Homework / Notice</label>
              <textarea
                rows={2}
                value={homework}
                onChange={(e) => setHomework(e.target.value)}
                placeholder="Assignments or reminders..."
                className="w-full rounded-xl bg-[#1c202a] border border-white/10 px-3 py-2 text-sm text-white placeholder-slate-500"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(e) => setPublishNow(e.target.checked)}
                className="rounded border-white/20 bg-[#1c202a] text-purple-500"
              />
              Publish immediately to daily feed
            </label>
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-purple-500/20 hover:opacity-95 transition-opacity cursor-pointer"
            >
              Save &amp; Publish Diary
            </button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
