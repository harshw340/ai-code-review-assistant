import { Link } from 'react-router-dom';
import { languageMeta, scoreTone, formatDate } from '../constants.js';

/** Shared row/card for a review, used on Dashboard, Project detail and History. */
export default function ReviewRow({ review, showProject = false }) {
  const lang = languageMeta(review.language);
  const tone = scoreTone(review.score);
  const projectName = review.projectId?.name;

  return (
    <Link
      to={`/reviews/${review._id}`}
      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-slate-800">
          {showProject && projectName ? projectName : `${lang.label} review`}
          {showProject && <span className="ml-2 text-xs font-normal text-slate-400">{lang.label}</span>}
        </p>
        <p className="text-xs text-slate-400">{formatDate(review.createdAt)}</p>
      </div>
      <span className={`badge shrink-0 ${tone.bg} ${tone.text}`}>{review.score}/100</span>
    </Link>
  );
}
