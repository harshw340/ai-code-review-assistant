import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as projectsApi from '../api/projects.js';
import * as reviewsApi from '../api/reviews.js';
import { apiError } from '../api/axios.js';
import { useToast } from '../context/ToastContext.jsx';
import { languageMeta } from '../constants.js';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import CodeEditor from '../components/CodeEditor.jsx';
import LanguageSelect from '../components/LanguageSelect.jsx';

export default function EditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [reviewing, setReviewing] = useState(false);

  useEffect(() => {
    projectsApi
      .get(id)
      .then((res) => {
        setProject(res.data.project);
        setLanguage(res.data.project.defaultLanguage);
      })
      .catch(() => setProject(null))
      .finally(() => setLoading(false));
  }, [id]);

  const onReview = async () => {
    if (!code.trim()) return;
    setReviewing(true);
    try {
      const { data } = await reviewsApi.create({ projectId: id, language, code });
      push('Review ready', 'success');
      navigate(`/reviews/${data.review._id}`);
    } catch (err) {
      // Per the LLD: show a toast and KEEP the code in the editor
      push(apiError(err, 'Review failed. Your code is still in the editor.'), 'error');
    } finally {
      setReviewing(false);
    }
  };

  if (loading) return <Loader text="Loading editor..." />;
  if (!project) {
    return (
      <EmptyState
        title="Project not found"
        hint="It may have been deleted, or it belongs to another user."
        action={
          <Link to="/projects" className="btn-primary">
            Back to projects
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <nav className="text-sm text-slate-400" aria-label="Breadcrumb">
        <Link to="/projects" className="hover:text-emerald-700 hover:underline">Projects</Link>
        <span className="mx-2">/</span>
        <Link to={`/projects/${id}`} className="hover:text-emerald-700 hover:underline">
          {project.name}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-slate-600">Editor</span>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="w-48">
          <label htmlFor="editor-language" className="label">Language</label>
          <LanguageSelect id="editor-language" value={language} onChange={setLanguage} disabled={reviewing} />
        </div>
        <div className="flex items-center gap-4">
          <span className={`text-xs ${code.length > 18000 ? 'text-amber-600' : 'text-slate-400'}`}>
            {code.length.toLocaleString()} / 20,000 characters
          </span>
          <button onClick={onReview} disabled={reviewing || !code.trim()} className="btn-primary !px-6">
            {reviewing ? (
              <>
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
                </svg>
                Reviewing...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2z" />
                </svg>
                Review Code
              </>
            )}
          </button>
        </div>
      </header>

      <CodeEditor value={code} onChange={setCode} language={languageMeta(language).monaco} />

      <p className="text-xs text-slate-400">
        Tip: write or paste code, then click Review Code. Reviews usually take 3-15 seconds.
      </p>

      {reviewing && (
        <div
          role="status"
          className="card border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          Reviewing your code... this can take a few seconds. Please keep this page open.
        </div>
      )}
    </div>
  );
}
