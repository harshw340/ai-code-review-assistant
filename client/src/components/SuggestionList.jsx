/**
 * One suggestion group (Readability / Performance / Best Practices).
 * LLM scores are directional - groups render the items the model returned.
 */
export default function SuggestionList({ title, items, emptyText = 'Nothing to report here.' }) {
  return (
    <section className="card p-5">
      <h3 className="mb-3 text-sm font-semibold text-slate-900">{title}</h3>
      {items && items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-400">{emptyText}</p>
      )}
    </section>
  );
}
