import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import * as projectsApi from '../api/projects.js';
import { apiError } from '../api/axios.js';
import { useToast } from '../context/ToastContext.jsx';
import { languageMeta, formatDate } from '../constants.js';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ReviewRow from '../components/ReviewRow.jsx';
import LanguageSelect from '../components/LanguageSelect.jsx';
import Modal from '../components/Modal.jsx';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [renameOpen, setRenameOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', defaultLanguage: 'javascript' });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    projectsApi
      .get(id)
      .then((res) => {
        setData(res.data);
        const p = res.data.project;
        setForm({ name: p.name, description: p.description || '', defaultLanguage: p.defaultLanguage });
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await projectsApi.update(id, {
        name: form.name,
        description: form.description,
        defaultLanguage: form.defaultLanguage,
      });
      setRenameOpen(false);
      push('Project updated', 'success');
      load();
    } catch (err) {
      push(apiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    const ok = window.confirm(
      `Delete project "${data.project.name}"? All of its reviews will be deleted too. This cannot be undone.`
    );
    if (!ok) return;
    try {
      await projectsApi.remove(id);
      push('Project deleted', 'success');
      navigate('/projects');
    } catch (err) {
      push(apiError(err), 'error');
    }
  };

  if (loading) return <Loader text="Loading project..." />;
  if (!data) {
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

  const lang = languageMeta(data.project.defaultLanguage);

  return (
    <div className="space-y-6">
      <nav className="text-sm text-slate-400" aria-label="Breadcrumb">
        <Link to="/projects" className="hover:text-emerald-700 hover:underline">Projects</Link>
        <span className="mx-2">/</span>
        <span className="text-slate-600">{data.project.name}</span>
      </nav>

      <header className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold text-slate-900">{data.project.name}</h1>
              <span className="badge bg-slate-100 text-slate-700">{lang.label}</span>
            </div>
            <p className="mt-1 max-w-xl text-sm text-slate-500">
              {data.project.description || 'No description.'}
            </p>
            <p className="mt-2 text-xs text-slate-400">Created {formatDate(data.project.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/projects/${id}/editor`} className="btn-primary">
              Open editor
            </Link>
            <button onClick={() => setRenameOpen(true)} className="btn-secondary">Edit</button>
            <button onClick={onDelete} className="btn-danger">Delete</button>
          </div>
        </div>
      </header>

      <section>
        <h2 className="mb-3 text-base font-semibold text-slate-900">Recent reviews</h2>
        {data.recentReviews.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {data.recentReviews.map((review) => (
              <ReviewRow key={review._id} review={review} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No reviews in this project yet"
            hint="Open the editor, paste some code and run your first review."
            action={
              <Link to={`/projects/${id}/editor`} className="btn-primary">
                Review some code
              </Link>
            }
          />
        )}
      </section>

      <Modal open={renameOpen} title="Edit project" onClose={() => setRenameOpen(false)}>
        <form onSubmit={onSave} className="space-y-4">
          <div>
            <label htmlFor="edit-name" className="label">Name</label>
            <input
              id="edit-name"
              type="text"
              required
              maxLength={80}
              className="input"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="edit-desc" className="label">Description</label>
            <textarea
              id="edit-desc"
              rows={2}
              maxLength={500}
              className="input"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="edit-lang" className="label">Default language</label>
            <LanguageSelect
              id="edit-lang"
              value={form.defaultLanguage}
              onChange={(v) => setForm((f) => ({ ...f, defaultLanguage: v }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setRenameOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
