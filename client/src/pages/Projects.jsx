import { useEffect, useState } from 'react';
import * as projectsApi from '../api/projects.js';
import { apiError } from '../api/axios.js';
import { useToast } from '../context/ToastContext.jsx';
import ProjectCard from '../components/ProjectCard.jsx';
import LanguageSelect from '../components/LanguageSelect.jsx';
import Modal from '../components/Modal.jsx';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';

export default function Projects() {
  const { push } = useToast();
  const [projects, setProjects] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', defaultLanguage: 'javascript' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const load = () => {
    projectsApi
      .list()
      .then((res) => setProjects(res.data.projects))
      .catch((err) => {
        setProjects([]);
        push(apiError(err), 'error');
      });
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onCreate = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      await projectsApi.create(form);
      setModalOpen(false);
      setForm({ name: '', description: '', defaultLanguage: 'javascript' });
      push('Project created', 'success');
      load();
    } catch (err) {
      setFormError(apiError(err, 'Could not create the project.'));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (project) => {
    const ok = window.confirm(
      `Delete project "${project.name}"? All of its reviews will be deleted too. This cannot be undone.`
    );
    if (!ok) return;
    try {
      await projectsApi.remove(project._id);
      push('Project deleted', 'success');
      load();
    } catch (err) {
      push(apiError(err), 'error');
    }
  };

  if (projects === null) return <Loader text="Loading projects..." />;

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">Organize your code into projects and review each one.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New project
        </button>
      </header>

      {projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          hint="A project groups your code reviews. Create one, then open its editor to paste code."
          action={
            <button onClick={() => setModalOpen(true)} className="btn-primary">
              Create your first project
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project._id} project={project} onDelete={onDelete} />
          ))}
        </div>
      )}

      <Modal open={modalOpen} title="New project" onClose={() => setModalOpen(false)}>
        <form onSubmit={onCreate} className="space-y-4">
          {formError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          )}
          <div>
            <label htmlFor="project-name" className="label">Name</label>
            <input
              id="project-name"
              type="text"
              required
              maxLength={80}
              className="input"
              placeholder="e.g. DSA practice"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="project-desc" className="label">Description (optional)</label>
            <textarea
              id="project-desc"
              rows={2}
              maxLength={500}
              className="input"
              placeholder="What is this project about?"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <label htmlFor="project-lang" className="label">Default language</label>
            <LanguageSelect
              id="project-lang"
              value={form.defaultLanguage}
              onChange={(v) => setForm((f) => ({ ...f, defaultLanguage: v }))}
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
