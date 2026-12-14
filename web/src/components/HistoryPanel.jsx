import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Clock, ExternalLink, Lock, RefreshCw, Trash2 } from 'lucide-react';
import { deleteHistoryItem, getHistory, toggleHistoryBookmark } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

function statusTone(status) {
  if (status === 'Dangerous') return 'text-rose-300 bg-rose-500/10 ring-rose-500/20';
  if (status === 'Suspicious') return 'text-amber-300 bg-amber-500/10 ring-amber-500/20';
  return 'text-emerald-300 bg-emerald-500/10 ring-emerald-500/20';
}

function formatTime(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return String(iso || '');
  }
}

export default function HistoryPanel({ refreshKey = 0, onPick, onViewReport, onStatsChange }) {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all'); // all | Dangerous | Suspicious | bookmarked
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  async function load(activeFilter = filter) {
    setLoading(true);
    setError('');

    try {
      const params = { limit: 12 };
      if (activeFilter === 'Dangerous' || activeFilter === 'Suspicious') {
        params.status = activeFilter;
      } else if (activeFilter === 'bookmarked') {
        params.bookmarked = 'true';
      }
      const data = await getHistory(params);
      setItems(Array.isArray(data) ? data : data?.value || []);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Failed to load scan history');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey, filter, isAuthenticated]);

  async function handleToggleBookmark(e, id) {
    e.stopPropagation();
    if (!isAuthenticated || !id) return;
    setBusyId(id);
    try {
      const res = await toggleHistoryBookmark(id);
      setItems((prev) =>
        prev.map((row) => (row.id === id ? { ...row, isBookmarked: res.isBookmarked } : row))
      );
      if (onStatsChange) onStatsChange();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update bookmark');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (!isAuthenticated || !id) return;
    setBusyId(id);
    try {
      await deleteHistoryItem(id);
      setItems((prev) => prev.filter((row) => row.id !== id));
      if (onStatsChange) onStatsChange();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete scan');
    } finally {
      setBusyId('');
    }
  }

  const filterButtons = [
    { id: 'all', label: 'All' },
    { id: 'Dangerous', label: 'Dangerous' },
    { id: 'Suspicious', label: 'Suspicious' },
    ...(isAuthenticated ? [{ id: 'bookmarked', label: 'Saved' }] : [])
  ];

  return (
    <div className="rounded-2xl bg-slate-900/40 ring-1 ring-slate-700/40 shadow-glow backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 px-5 py-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-200">
            {isAuthenticated ? 'Your Private Scan History' : 'Recent Public Scans'}
          </h3>
          <div className="mt-0.5 text-xs text-slate-500">
            {isAuthenticated
              ? 'Click a scan to open its report or reload it into the scanner'
              : 'Sign in to save private scan history and bookmark threats'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => load(filter)}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-950/40 px-3 py-2 text-xs font-semibold text-slate-200 ring-1 ring-slate-700/40 transition hover:ring-slate-600/60"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="px-5 py-4">
        {!isAuthenticated ? (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-cyan-500/5 px-4 py-3 ring-1 ring-cyan-500/20">
            <div className="flex items-center gap-2.5 text-xs text-slate-300">
              <Lock className="h-4 w-4 text-cyan-300 shrink-0" />
              <span>Log in to keep your scans private, bookmark critical threats, and track risk analytics.</span>
            </div>
            <Link
              to="/login"
              className="rounded-lg bg-cyan-400/15 px-3 py-1.5 text-xs font-bold text-cyan-200 ring-1 ring-cyan-400/30 hover:bg-cyan-400/25"
            >
              Log In
            </Link>
          </div>
        ) : null}

        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => (
            <button
              type="button"
              key={btn.id}
              onClick={() => setFilter(btn.id)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ring-1 ${
                filter === btn.id
                  ? 'bg-cyan-400/15 text-cyan-200 ring-cyan-400/40'
                  : 'bg-slate-950/40 text-slate-400 ring-slate-800 hover:text-slate-200'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {error ? (
          <div className="mb-3 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200 ring-1 ring-rose-500/25">
            {error}
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="rounded-xl bg-slate-950/30 px-4 py-6 text-center text-sm text-slate-400">
            {loading ? 'Loading scan history...' : 'No scans found for this filter yet.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((row, idx) => (
              <div
                key={`${row.id || row.createdAt}-${idx}`}
                className="group rounded-xl bg-slate-950/45 px-3.5 py-3 ring-1 ring-slate-700/40 transition hover:ring-slate-600/70"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onPick(row.input, row.type)}
                    className="min-w-0 flex-1 text-left"
                    title="Click to load into scanner"
                  >
                    <div className="flex items-center gap-2">
                      {row.type ? (
                        <span className="rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                          {row.type}
                        </span>
                      ) : null}
                      <div className="truncate text-sm font-semibold text-slate-200 group-hover:text-cyan-200 transition">
                        {row.input}
                      </div>
                    </div>
                    <div className="mt-1 inline-flex items-center gap-2 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTime(row.createdAt)}
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${statusTone(row.status)}`}>
                      {row.status}
                    </span>
                    <span className="rounded-full bg-slate-800/70 px-2.5 py-0.5 text-xs font-semibold text-slate-100 ring-1 ring-slate-700/40">
                      {Math.round(Number(row.score || 0))}
                    </span>

                    {row.id && onViewReport ? (
                      <button
                        type="button"
                        onClick={() => onViewReport(row)}
                        title="Open full report"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-cyan-300"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                    ) : null}

                    {isAuthenticated && row.id ? (
                      <>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={(e) => handleToggleBookmark(e, row.id)}
                          title={row.isBookmarked ? 'Remove bookmark' : 'Bookmark scan'}
                          className={`rounded-lg p-1.5 transition hover:bg-slate-800 ${
                            row.isBookmarked ? 'text-amber-300' : 'text-slate-400 hover:text-amber-200'
                          }`}
                        >
                          <Bookmark className={`h-3.5 w-3.5 ${row.isBookmarked ? 'fill-amber-300' : ''}`} />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === row.id}
                          onClick={(e) => handleDelete(e, row.id)}
                          title="Delete scan"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
