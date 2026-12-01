import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import * as reviewsApi from '../api/reviews.js';
import * as projectsApi from '../api/projects.js';
import { apiError } from '../api/axios.js';
import { useToast } from '../context/ToastContext.jsx';
import { languageMeta, scoreTone, formatDate } from '../constants.js';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function HistoryPage() {
  const navigate = useNavigate();
  const { push } = useToast();

  const [projects, setProjects] = useState([]);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    projectsApi
      .list()
      .then((res) => setProjects(res.data.projects))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    reviewsApi
      .list({ page, limit: 10, ...(filter ? { projectId: filter } : {}) })
      .then((res) => setData(res.data))
      .catch((err) => {
        setData({ reviews: [], total: 0, page: 1, pages: 1 });
        push(apiError(err), 'error');
      })
      .finally(() => setLoading(false));
  }, [filter, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const onFilterChange = (value) => {
    setFilter(value);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">History</h1>
          <p className="mt-1 text-sm text-slate-500">All your past reviews, newest first.</p>
        </div>
        <div className="w-56">
          <label htmlFor="history-filter" className="label">Filter by project</label>
          <select
            id="history-filter"
            className="input"
            value={filter}
            onChange={(e) => onFilterChange(e.target.value)}
          >
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {loading ? (
        <Loader text="Loading history..." />
      ) : !data || data.reviews.length === 0 ? (
        <EmptyState
          title={filter ? 'No reviews for this project yet' : 'No reviews yet'}
          hint="Open a project's editor, paste code and run a review - it will appear here."
          action={
            <Link to="/projects" className="btn-primary">
              Go to projects
            </Link>
          }
        />
      ) : (
        <>
          <div className="card overflow-x-auto scroll-slim">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Language</th>
                  <th className="px-4 py-3 font-medium">Score</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3" aria-label="Open review" />
                </tr>
              </thead>
              <tbody>
                {data.reviews.map((review) => {
                  const lang = languageMeta(review.language);
                  const tone = scoreTone(review.score);
                  return (
                    <tr
                      key={review._id}
                      onClick={() => navigate(`/reviews/${review._id}`)}
                      className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-emerald-50/40"
                    >
                      <td className="max-w-[220px] truncate px-4 py-3 font-medium text-slate-800">
                        {review.projectId?.name || 'Deleted project'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{lang.label}</td>
                      <td className="px-4 py-3">
                        <span className={`badge ${tone.bg} ${tone.text}`}>{review.score}/100</span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(review.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <svg viewBox="0 0 24 24" className="ml-auto h-4 w-4 text-slate-300" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9 18l6-6-6-6" />
                        </svg>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-sm">
            <p className="text-slate-500">
              {data.total} review{data.total === 1 ? '' : 's'} - page {data.page} of {data.pages}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={data.page <= 1}
                className="btn-secondary"
              >
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
                disabled={data.page >= data.pages}
                className="btn-secondary"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
