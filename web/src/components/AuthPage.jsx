import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function AuthPage({ initialMode = 'login' }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, login, register, loginDemo } = useAuth();

  const redirectTo = location.state?.from || '/app';

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
    navigate(nextMode === 'signup' ? '/signup' : '/login', {
      replace: true,
      state: location.state
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    if (mode === 'signup') {
      if (name.trim().length < 2) {
        setError('Name must be at least 2 characters.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await register({ name: name.trim(), email: cleanEmail, password });
      } else {
        await login({ email: cleanEmail, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin() {
    setError('');
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to start demo session.');
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden selection:bg-cyan-500/30">
      {/* Ambient glows */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-28 left-1/2 h-[36rem] w-[54rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-cyan-500/15 via-violet-500/15 to-fuchsia-500/15 blur-[130px]" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-cyan-500/10 blur-[110px]" />
      </div>

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-violet-500 shadow-glow">
            <ShieldCheck className="h-5 w-5 text-slate-950" />
          </div>
          <span className="text-lg font-black tracking-tight text-white">RealityCheck AI</span>
        </Link>
      </header>

      {/* Auth Card */}
      <main className="relative z-10 mx-auto w-full max-w-md px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="rounded-3xl bg-gradient-to-r from-cyan-500/25 via-violet-500/25 to-fuchsia-500/25 p-[1px] shadow-premium"
        >
          <div className="rounded-3xl bg-slate-900/90 p-7 backdrop-blur-xl ring-1 ring-white/5 sm:p-8">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-950/70 p-1.5 ring-1 ring-slate-800">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-xl py-2.5 text-sm font-bold transition ${
                  mode === 'login'
                    ? 'bg-gradient-to-r from-cyan-400 to-violet-400 text-slate-950 shadow-glow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`rounded-xl py-2.5 text-sm font-bold transition ${
                  mode === 'signup'
                    ? 'bg-gradient-to-r from-cyan-400 to-violet-400 text-slate-950 shadow-glow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mt-6">
              <h1 className="text-2xl font-black tracking-tight text-white">
                {mode === 'login' ? 'Welcome back, Analyst' : 'Start Protecting Yourself'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-400">
                {mode === 'login'
                  ? 'Sign in to access your private scan history, saved reports, and analytics.'
                  : 'Create a free RealityCheck AI account to save threat reports and track detections.'}
              </p>
            </div>

            {error ? (
              <div className="mt-5 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200 ring-1 ring-rose-500/30">
                {error}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'signup' ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Mercer"
                      autoComplete="name"
                      className="w-full rounded-xl bg-slate-950/70 py-3 pl-10 pr-4 text-sm text-slate-100 ring-1 ring-slate-700/60 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                    />
                  </div>
                </div>
              ) : null}

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    autoComplete="email"
                    className="w-full rounded-xl bg-slate-950/70 py-3 pl-10 pr-4 text-sm text-slate-100 ring-1 ring-slate-700/60 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    className="w-full rounded-xl bg-slate-950/70 py-3 pl-10 pr-11 text-sm text-slate-100 ring-1 ring-slate-700/60 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'signup' ? (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      className="w-full rounded-xl bg-slate-950/70 py-3 pl-10 pr-4 text-sm text-slate-100 ring-1 ring-slate-700/60 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
                    />
                  </div>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting || demoLoading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-violet-400 to-fuchsia-400 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-glow transition hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {mode === 'login' ? 'Signing In...' : 'Creating Account...'}
                  </>
                ) : (
                  <>
                    {mode === 'login' ? 'Sign In to Dashboard' : 'Create Analyst Account'}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-800" />
              <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500">or</span>
              <div className="h-px flex-1 bg-slate-800" />
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={submitting || demoLoading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950/70 px-4 py-3 text-sm font-semibold text-cyan-200 ring-1 ring-cyan-500/30 transition hover:bg-cyan-500/10 disabled:opacity-60"
              >
                {demoLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4 text-cyan-300" />
                )}
                One-Click Demo Analyst Login
              </button>

              <Link
                to="/app"
                className="flex w-full items-center justify-center rounded-2xl px-4 py-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-800/40 hover:text-slate-200"
              >
                Continue as Guest (Scanner without saving private history)
              </Link>
            </div>
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-slate-500">
        RealityCheck AI &bull; End-to-End Threat Intelligence
      </footer>
    </div>
  );
}

