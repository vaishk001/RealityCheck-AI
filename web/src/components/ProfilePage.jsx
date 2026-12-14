import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getHistory } from '../lib/api.js';

export default function ProfilePage() {
  const { user, stats, isAuthenticated, initializing, logout, updateProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [bookmarked, setBookmarked] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user]);

  useEffect(() => {
    if (!isAuthenticated) return;
    refreshProfile();
    setLoadingSaved(true);
    getHistory({ limit: 10, bookmarked: 'true' })
      .then((rows) => setBookmarked(Array.isArray(rows) ? rows : []))
      .catch(() => setBookmarked([]))
      .finally(() => setLoadingSaved(false));
  }, [isAuthenticated, refreshProfile]);

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-cyan-400" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/profile' }} replace />;
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    const payload = {};
    if (name.trim() && name.trim() !== user?.name) {
      payload.name = name.trim();
    }
    if (newPassword) {
      if (newPassword.length < 6) {
        setFeedback({ type: 'error', text: 'New password must be at least 6 characters.' });
        return;
      }
      if (!currentPassword) {
        setFeedback({ type: 'error', text: 'Enter your current password to change it.' });
        return;
      }
      payload.currentPassword = currentPassword;
      payload.newPassword = newPassword;
    }

    if (Object.keys(payload).length === 0) {
      setFeedback({ type: 'error', text: 'No changes to save.' });
      return;
    }

    setSaving(true);
    try {
      await updateProfile(payload);
      setCurrentPassword('');
      setNewPassword('');
      setFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.response?.data?.message || err?.message || 'Failed to update profile.'
      });
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-cyan-500/30">
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-24 left-1/2 h-[32rem] w-[50rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-500/10 via-violet-500/10 to-fuchsia-500/10 blur-[120px]" />
      </div>

      <header className="relative border-b border-slate-800/60 bg-slate-950/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            to="/app"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-300 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 ring-1 ring-rose-500/30 transition hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log Out
          </button>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 py-10 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-5 rounded-3xl bg-slate-900/60 p-6 ring-1 ring-slate-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${
                user?.avatarColor || 'from-cyan-400 to-violet-500'
              } text-2xl font-black text-slate-950 shadow-glow`}
            >
              {(user?.name || 'A').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-white">{user?.name}</h1>
                <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300 ring-1 ring-cyan-500/30">
                  {user?.role || 'analyst'}
                </span>
              </div>
              <p className="text-sm text-slate-400">{user?.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-slate-950/60 px-4 py-3 ring-1 ring-slate-800">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <Activity className="h-3.5 w-3.5 text-cyan-300" />
                Scans
              </div>
              <div className="mt-1 text-xl font-black text-white">{stats?.totalScans ?? 0}</div>
            </div>
            <div className="rounded-2xl bg-slate-950/60 px-4 py-3 ring-1 ring-slate-800">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-300" />
                Dangerous
              </div>
              <div className="mt-1 text-xl font-black text-rose-300">{stats?.dangerousCount ?? 0}</div>
            </div>
            <div className="rounded-2xl bg-slate-950/60 px-4 py-3 ring-1 ring-slate-800">
              <div className="flex items-center justify-center gap-1 text-xs text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                Safe
              </div>
              <div className="mt-1 text-xl font-black text-emerald-300">{stats?.safeCount ?? 0}</div>
            </div>
          </div>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Edit Account Settings */}
          <form
            onSubmit={handleSaveProfile}
            className="space-y-5 rounded-3xl bg-slate-900/50 p-6 ring-1 ring-slate-800 lg:col-span-5"
          >
            <div className="flex items-center gap-2">
              <UserIcon className="h-4 w-4 text-cyan-300" />
              <h2 className="text-base font-bold text-white">Account Settings</h2>
            </div>

            {feedback.text ? (
              <div
                className={`rounded-xl px-4 py-3 text-sm ring-1 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-500/10 text-emerald-200 ring-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-200 ring-rose-500/30'
                }`}
              >
                {feedback.text}
              </div>
            ) : null}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 ring-1 ring-slate-700/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
              />
            </div>

            <div className="border-t border-slate-800/80 pt-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <KeyRound className="h-3.5 w-3.5 text-violet-300" />
                Change Password (optional)
              </div>

              <div className="space-y-3">
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Current password"
                  className="w-full rounded-xl bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 ring-1 ring-slate-700/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                />
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 chars)"
                  className="w-full rounded-xl bg-slate-950/70 px-3.5 py-2.5 text-sm text-slate-100 ring-1 ring-slate-700/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-violet-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-glow transition hover:opacity-95 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>

          {/* Bookmarked Reports */}
          <div className="rounded-3xl bg-slate-900/50 p-6 ring-1 ring-slate-800 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-amber-300" />
                <h2 className="text-base font-bold text-white">Saved Threat Reports</h2>
              </div>
              <span className="text-xs text-slate-400">{bookmarked.length} saved</span>
            </div>

            {loadingSaved ? (
              <div className="py-10 text-center text-sm text-slate-400">Loading saved reports...</div>
            ) : bookmarked.length === 0 ? (
              <div className="rounded-2xl bg-slate-950/50 p-8 text-center text-sm text-slate-400 ring-1 ring-slate-800/70">
                No bookmarked scans yet. Bookmark critical scans from the Dashboard or Report page to keep them here.
              </div>
            ) : (
              <div className="space-y-3">
                {bookmarked.map((item) => (
                  <Link
                    key={item.id}
                    to={`/report/${item.id}`}
                    state={item.result ? { result: item.result, reportSeed: item.input, scanId: item.id } : undefined}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-slate-950/60 p-4 ring-1 ring-slate-800 transition hover:ring-cyan-400/40"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                          {item.type}
                        </span>
                        <p className="truncate text-sm font-semibold text-slate-200">{item.input}</p>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{new Date(item.createdAt).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-200">
                        {Math.round(Number(item.score || 0))}/100
                      </span>
                      <ExternalLink className="h-4 w-4 text-cyan-300" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

