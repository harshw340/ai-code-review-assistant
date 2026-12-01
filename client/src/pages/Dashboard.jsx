import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as dashboardApi from '../api/dashboard.js';
import Loader from '../components/Loader.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ReviewRow from '../components/ReviewRow.jsx';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .stats()
      .then((res) => setStats(res.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading your dashboard..." />;

  if (!stats) {
    return (
      <EmptyState
        title="Dashboard unavailable"
        hint="We could not load your stats. Is the API server running?"
        action={
          <button onClick={() => window.location.reload()} className="btn-primary">
            Retry
          </button>
        }
      />
    );
  }

  const hasContent = stats.totalProjects > 0 || stats.totalReviews > 0;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your projects, reviews and average code quality at a glance.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Projects" value={stats.totalProjects} />
        <StatCard label="Reviews" value={stats.totalReviews} />
        <StatCard
          label="Average score"
          value={stats.averageScore ?? '--'}
          hint={stats.averageScore != null ? 'directional' : 'no reviews yet'}
        />
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent reviews</h2>
          <Link to="/history" className="text-sm font-medium text-emerald-700 hover:underline">
            View all
          </Link>
        </div>
        {stats.recentReviews.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {stats.recentReviews.map((review) => (
              <ReviewRow key={review._id} review={review} showProject />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No reviews yet"
            hint="Create a project, paste some code and click Review Code to see your first AI review here."
            action={
              <Link to="/projects" className="btn-primary">
                Go to projects
              </Link>
            }
          />
        )}
      </section>

      {!hasContent && (
        <p className="text-center text-xs text-slate-400">
          Tip: JavaScript, Python, Java, C++ and C are supported.
        </p>
      )}
    </div>
  );
}

function StatCard({ label, value, hint }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
