import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as reviewsApi from '../api/reviews.js';
import { apiError } from '../api/axios.js';
import { useToast } from '../context/ToastContext.jsx';
import { languageMeta, formatDate } from '../constants.js';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ScoreRing from '../components/ScoreRing.jsx';
import SuggestionList from '../components/SuggestionList.jsx';
import CodeEditor from '../components/CodeEditor.jsx';
import { DiffEditor } from '@monaco-editor/react';

const VIEWS = [
  { key: 'diff', label: 'Diff view' },
  { key: 'optimized', label: 'Optimized' },
  { key: 'original', label: 'Original' },
];

export default function ReviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();
  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('diff');

  useEffect(() => {
    reviewsApi
      .get(id)
      .then((res) => setReview(res.data.review))
      .catch(() => setReview(null))
      .finally(() => setLoading(false));
  }, [id]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(review.optimizedCode);
      push('Optimized code copied to clipboard', 'success');
    } catch {
      push('Could not access the clipboard', 'error');
    }
  };

  const onDelete = async () => {
    const ok = window.confirm('Delete this review permanently?');
    if (!ok) return;
    try {
      await reviewsApi.remove(id);
      push('Review deleted', 'success');
      navigate('/history');
    } catch (err) {
      push(apiError(err), 'error');
    }
  };

  if (loading) return <Loader text="Loading review..." />;
  if (!review) {
    return (
      <EmptyState
        title="Review not found"
        hint="It may have been deleted, or it belongs to another user."
        action={
          <Link to="/history" className="btn-primary">
            Back to history
          </Link>
        }
      />
    );
  }

  const lang = languageMeta(review.language);
  const isDemo = review.model === 'mock-reviewer';
  const projectName = review.projectId?.name;

  return (
    <div className="space-y-6">
      <nav className="text-sm text-slate-400" aria-label="Breadcrumb">
        <Link to="/history" className="hover:text-emerald-700 hover:underline">History</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-600">Review</span>
      </nav>

      <header className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            {lang.label} review {projectName && <span className="font-normal text-slate-400">- {projectName}</span>}
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            {formatDate(review.createdAt)} - model: {review.model}
          </p>
        </div>
        <button onClick={onDelete} className="btn-danger">Delete review</button>
      </header>

      {isDemo && (
        <div role="status" className="card border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Demo mode: this review was generated locally because no Gemini API key is configured on the
          server. Add GEMINI_API_KEY (and GEMINI_MODEL) to the server environment for real AI reviews.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card flex items-center justify-center p-6">
          <ScoreRing score={review.score} />
        </div>
        <section className="card p-5 lg:col-span-2">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Code explanation</h2>
          <p className="text-sm leading-relaxed text-slate-700">{review.explanation}</p>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <SuggestionList title="Readability issues" items={review.readabilityIssues} />
        <SuggestionList title="Performance suggestions" items={review.performanceSuggestions} />
        <SuggestionList title="Best practices" items={review.bestPractices} />
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Optimized code</h2>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-slate-200 bg-white p-0.5" role="tablist" aria-label="Code view">
              {VIEWS.map((v) => (
                <button
                  key={v.key}
                  role="tab"
                  aria-selected={view === v.key}
                  onClick={() => setView(v.key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    view === v.key ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <button onClick={onCopy} className="btn-secondary">Copy optimized</button>
          </div>
        </div>

        {view === 'diff' ? (
          <div className="overflow-hidden rounded-lg border border-slate-700">
            <DiffEditor
              height="480px"
              language={lang.monaco}
              original={review.originalCode}
              modified={review.optimizedCode}
              theme="vs-dark"
              options={{
                readOnly: true,
                renderSideBySide: true,
                minimap: { enabled: false },
                fontSize: 13,
                automaticLayout: true,
                scrollBeyondLastLine: false,
              }}
              loading={
                <div className="flex h-full items-center justify-center bg-slate-900 text-sm text-slate-400">
                  Loading diff viewer...
                </div>
              }
            />
          </div>
        ) : view === 'optimized' ? (
          <CodeEditor
            value={review.optimizedCode}
            onChange={() => {}}
            language={lang.monaco}
            readOnly
            height="480px"
          />
        ) : (
          <CodeEditor
            value={review.originalCode}
            onChange={() => {}}
            language={lang.monaco}
            readOnly
            height="480px"
          />
        )}
      </section>
    </div>
  );
}
