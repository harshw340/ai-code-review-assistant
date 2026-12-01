import { scoreTone } from '../constants.js';

/** Circular 0-100 score indicator with a tone color per band. */
export default function ScoreRing({ score, size = 120 }) {
  const tone = scoreTone(score);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`Code quality score ${score} out of 100`}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={tone.stroke}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
        />
        <text x="60" y="58" textAnchor="middle" className="fill-slate-900 text-2xl font-bold" style={{ fontSize: 28 }}>
          {score}
        </text>
        <text x="60" y="80" textAnchor="middle" className="fill-slate-400" style={{ fontSize: 11 }}>
          / 100
        </text>
      </svg>
      <span className={`badge ${tone.bg} ${tone.text}`}>Quality score</span>
    </div>
  );
}
