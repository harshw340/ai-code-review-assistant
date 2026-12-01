import { LANGUAGES } from '../constants.js';

/** Language dropdown for the editor page and project forms. */
export default function LanguageSelect({ value, onChange, id = 'language', disabled = false }) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className="input"
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.value} value={lang.value}>
          {lang.label}
        </option>
      ))}
    </select>
  );
}
