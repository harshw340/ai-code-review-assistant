export default function Loader({ fullScreen = false, text = 'Loading...' }) {
  const spinner = (
    <svg className="h-6 w-6 animate-spin text-emerald-600" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z" />
    </svg>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50">
        {spinner}
        <p className="text-sm text-slate-500">{text}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16" role="status">
      {spinner}
      <p className="text-sm text-slate-500">{text}</p>
    </div>
  );
}
