import {
  AlertTriangle,
  Bookmark,
  Calendar,
  Download,
  Eye,
  FileText,
} from 'lucide-react';
import { REGULATION_COLORS, TYPE_COLORS } from '../constants/filters';

export default function PaperCard({
  paper,
  isSaved,
  onToggleSave,
  onPreview,
  onReport,
}) {
  const regBadge =
    REGULATION_COLORS[paper.regulation] ||
    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
  const typeBadge =
    TYPE_COLORS[paper.type] ||
    'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition-all">
      <div>
        {/* Top Badges & Bookmark */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${regBadge}`}
            >
              {paper.regulation}
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${typeBadge}`}
            >
              {paper.type}
            </span>
            {paper.reportedBroken && (
              <span
                title="A student flagged this PDF link as broken"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
              >
                <AlertTriangle className="h-3 w-3" />
                Flagged
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleSave(paper)}
            aria-label={isSaved ? 'Remove from My Saved Papers' : 'Save to My Saved Papers'}
            title={isSaved ? 'Remove from My Saved Papers' : 'Save to My Saved Papers'}
            className={`p-2 rounded-xl border transition-colors shrink-0 ${
              isSaved
                ? 'bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-950/80 dark:border-indigo-800 dark:text-indigo-400'
                : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-indigo-600 dark:bg-slate-800/70 dark:border-slate-700 dark:hover:text-indigo-400'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Title & Subject Code */}
        <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 mb-1">
          {paper.title}
        </h3>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
          <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
            <FileText className="h-3 w-3 text-indigo-500" />
            {paper.subjectCode}
          </span>
          {paper.shortName && (
            <span className="text-slate-500 dark:text-slate-400">
              ({paper.shortName})
            </span>
          )}
        </div>

        {/* Metadata Pills */}
        <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs mb-4">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
              Branch
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {paper.program} · {paper.branch}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
              Semester
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Sem {paper.semester}
            </span>
          </div>
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 font-semibold">
              Exam Date
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
              <Calendar className="h-3 w-3 text-slate-400" />
              {paper.examDate}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPreview(paper)}
          className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all active:scale-[0.98]"
        >
          <Eye className="h-4 w-4" />
          Preview
        </button>

        <a
          href={paper.pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
          download
          className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 transition-all active:scale-[0.98]"
        >
          <Download className="h-4 w-4" />
          Download
        </a>

        <button
          type="button"
          onClick={() => onReport(paper)}
          title="Report broken PDF link"
          aria-label="Report broken PDF link"
          className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors active:scale-95"
        >
          <AlertTriangle className="h-4 w-4" />
        </button>
      </div>
    </article>
  );
}
