/** Language metadata shared by the editor, selects and badges. */
export const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript', monaco: 'javascript' },
  { value: 'python', label: 'Python', monaco: 'python' },
  { value: 'java', label: 'Java', monaco: 'java' },
  { value: 'cpp', label: 'C++', monaco: 'cpp' },
  { value: 'c', label: 'C', monaco: 'c' },
];

export const languageMeta = (value) =>
  LANGUAGES.find((l) => l.value === value) ?? LANGUAGES[0];

/** Tailwind classes for score chips / rings, by band. */
export function scoreTone(score) {
  if (score >= 80) return { text: 'text-emerald-700', bg: 'bg-emerald-100', stroke: '#10b981' };
  if (score >= 60) return { text: 'text-amber-700', bg: 'bg-amber-100', stroke: '#f59e0b' };
  return { text: 'text-rose-700', bg: 'bg-rose-100', stroke: '#f43f5e' };
}

export function formatDate(value) {
  const d = new Date(value);
  return d.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
