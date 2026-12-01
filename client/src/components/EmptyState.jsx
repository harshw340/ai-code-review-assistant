export default function EmptyState({ title, hint, action }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <svg viewBox="0 0 24 24" className="mb-1 h-10 w-10 text-slate-300" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 9l-3 3 3 3M16 9l3 3-3 3M13 5l-2 14" />
      </svg>
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
      {hint && <p className="max-w-sm text-sm text-slate-500">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
