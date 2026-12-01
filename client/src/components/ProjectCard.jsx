import { Link } from 'react-router-dom';
import { languageMeta, formatDate } from '../constants.js';

/** Project tile used on the Projects page grid. */
export default function ProjectCard({ project, onDelete }) {
  const lang = languageMeta(project.defaultLanguage);

  return (
    <div className="card flex flex-col p-5">
      <div className="mb-2 flex items-start justify-between gap-2">
        <Link
          to={`/projects/${project._id}`}
          className="text-base font-semibold text-slate-900 hover:text-emerald-700"
        >
          {project.name}
        </Link>
        <span className={`badge ${lang.value === 'javascript' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
          {lang.label}
        </span>
      </div>
      <p className="mb-4 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500">
        {project.description || 'No description.'}
      </p>
      <div className="mt-auto flex items-center justify-between">
        <span className="text-xs text-slate-400">{formatDate(project.createdAt)}</span>
        <div className="flex gap-2">
          <Link
            to={`/projects/${project._id}/editor`}
            className="btn-primary !px-3 !py-1.5 text-xs"
          >
            Open editor
          </Link>
          <button
            onClick={() => onDelete(project)}
            className="btn-danger !px-3 !py-1.5 text-xs"
            aria-label={`Delete project ${project.name}`}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
