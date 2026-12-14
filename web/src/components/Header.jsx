import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, BrainCircuit, LogIn, LogOut, ShieldCheck, User, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

function Pill({ tone = 'slate', icon: Icon, label }) {
  const tones = {
    green: 'bg-emerald-500/10 text-emerald-200 ring-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-200 ring-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-200 ring-rose-500/20',
    slate: 'bg-slate-500/10 text-slate-200 ring-slate-500/20'
  };

  return (
    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs ring-1 ${tones[tone]}`}>
      {Icon ? <Icon className="h-3.5 w-3.5" /> : null}
      <span className="font-medium">{label}</span>
    </div>
  );
}

function getInitials(name) {
  const parts = String(name || 'A').trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export default function Header({ backendStatus, aiStatus, aiProvider = '', threatIntelStatus }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const backendTone = backendStatus === 'connected' ? 'green' : backendStatus === 'error' ? 'rose' : 'slate';
  const aiTone = aiStatus === 'active' ? 'green' : aiStatus === 'degraded' ? 'amber' : aiStatus === 'disabled' ? 'rose' : 'slate';
  const intelTone =
    threatIntelStatus === 'ready'
      ? 'green'
      : threatIntelStatus === 'missing'
        ? 'amber'
        : threatIntelStatus === 'error'
          ? 'rose'
          : 'slate';

  const aiLabel = (() => {
    if (aiStatus === 'active') {
      if (aiProvider === 'gemini') return 'AI Active · Gemini';
      if (aiProvider === 'ollama') return 'AI Active · Ollama';
      return 'AI Active';
    }
    if (aiStatus === 'degraded') return 'AI Degraded';
    if (aiStatus === 'disabled') return 'AI Disabled';
    return 'AI Unknown';
  })();

  function handleLogout() {
    logout();
    if (location.pathname === '/profile') {
      navigate('/', { replace: true });
    }
  }

  return (
    <header className="relative border-b border-slate-800/50 bg-slate-950/60 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-6 py-4">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link to="/" className="group flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-violet-500 shadow-glow transition group-hover:scale-105">
                <ShieldCheck className="h-5 w-5 text-slate-950" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tracking-tight text-slate-100 group-hover:text-cyan-300 transition">
                    RealityCheck AI
                  </span>
                  <span className="hidden sm:inline-flex items-center rounded-full bg-slate-900/70 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300 ring-1 ring-slate-700/50">
                    Digital Risk Intelligence
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Explainable scam detection for links, emails, documents &amp; messages.
                </p>
              </div>
            </Link>

            {/* Mobile auth quick action */}
            <div className="flex items-center gap-2 lg:hidden">
              {isAuthenticated ? (
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 ring-1 ring-slate-700"
                >
                  <User className="h-3.5 w-3.5 text-cyan-300" />
                  {user?.name}
                </Link>
              ) : (
                <Link
                  to="/login"
                  state={{ from: location.pathname }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400/15 px-3 py-1.5 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-400/30"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Log In
                </Link>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <div className="flex flex-wrap items-center gap-2">
              <Pill
                tone={backendTone}
                icon={Activity}
                label={
                  backendStatus === 'connected'
                    ? 'Backend Connected'
                    : backendStatus === 'error'
                      ? 'Backend Offline'
                      : 'Backend Checking'
                }
              />
              <Pill tone={aiTone} icon={BrainCircuit} label={aiLabel} />
              <Pill
                tone={intelTone}
                icon={ShieldCheck}
                label={
                  threatIntelStatus === 'ready'
                    ? 'Threat Intel Ready'
                    : threatIntelStatus === 'missing'
                      ? 'Threat Intel Not Configured'
                      : threatIntelStatus === 'error'
                        ? 'Threat Intel Offline'
                        : 'Threat Intel Checking'
                }
              />
            </div>

            <div className="hidden lg:block h-5 w-px bg-slate-800" />

            {/* Desktop Account / Auth controls */}
            <div className="hidden lg:flex items-center gap-2">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-2 rounded-xl bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-100 ring-1 ring-slate-700/60 transition hover:ring-cyan-400/50"
                  >
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br ${user?.avatarColor || 'from-cyan-400 to-blue-500'
                        } text-[11px] font-black text-slate-950`}
                    >
                      {getInitials(user?.name)}
                    </span>
                    <span className="max-w-[120px] truncate">{user?.name}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Log Out"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900/60 px-3 py-2 text-xs font-semibold text-slate-300 ring-1 ring-slate-700/50 transition hover:bg-rose-500/10 hover:text-rose-200 hover:ring-rose-500/30"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    state={{ from: location.pathname }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-200 ring-1 ring-slate-700/60 transition hover:bg-slate-800/70"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-400 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-glow transition hover:opacity-90"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
