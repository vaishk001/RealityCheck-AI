import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, Bookmark, Flame, ShieldAlert, ShieldCheck, Radar } from 'lucide-react';
import Header from './Header.jsx';
import Scanner from './Scanner.jsx';
import QuickTemplates from './QuickTemplates.jsx';
import HistoryPanel from './HistoryPanel.jsx';
import ThreatsPanel from './ThreatsPanel.jsx';
import HowItWorks from './HowItWorks.jsx';
import {
  getBackendHealth,
  getHistoryStats,
  getSystemStatus,
  scanEmail,
  scanFile,
  scanText,
  scanUrl
} from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';

function isAiDegraded(reasons = []) {
  const joined = (Array.isArray(reasons) ? reasons : []).join(' ').toLowerCase();
  return /timeout|disabled|unavailable|invalid|model not found/i.test(joined);
}

function StatCard({ icon: Icon, label, value, tone = 'cyan' }) {
  const tones = {
    cyan: 'text-cyan-300 bg-cyan-500/10 ring-cyan-500/20',
    rose: 'text-rose-300 bg-rose-500/10 ring-rose-500/20',
    emerald: 'text-emerald-300 bg-emerald-500/10 ring-emerald-500/20',
    amber: 'text-amber-300 bg-amber-500/10 ring-amber-500/20'
  };

  return (
    <div className="rounded-2xl bg-slate-900/50 p-4 ring-1 ring-slate-800/80 backdrop-blur">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</span>
        <span className={`rounded-lg p-1.5 ring-1 ${tones[tone]}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-2 text-2xl font-black tracking-tight text-white">{value}</div>
    </div>
  );
}

export default function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [input, setInput] = useState(() => location.state?.prefill || '');
  const [activeTab, setActiveTab] = useState(() => location.state?.tab || 'text');
  const [workspaceTab, setWorkspaceTab] = useState('scanner'); // 'scanner' | 'community'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [stats, setStats] = useState({
    totalScans: 0,
    dangerousCount: 0,
    suspiciousCount: 0,
    safeCount: 0,
    bookmarkedCount: 0,
    avgScore: 0
  });

  const [backendStatus, setBackendStatus] = useState('checking');
  const [aiStatus, setAiStatus] = useState('unknown');
  const [aiProvider, setAiProvider] = useState('');
  const [threatIntelStatus, setThreatIntelStatus] = useState('checking');

  const refreshStats = useCallback(async () => {
    try {
      const data = await getHistoryStats();
      if (data) setStats(data);
    } catch {
      // Ignore transient stats errors
    }
  }, []);

  useEffect(() => {
    if (location.state?.prefill) {
      setInput(location.state.prefill);
      if (location.state.tab) setActiveTab(location.state.tab);
    }
  }, [location.state]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats, isAuthenticated, historyRefreshKey]);

  useEffect(() => {
    let active = true;
    async function ping() {
      try {
        const status = await getSystemStatus();
        if (!active) return;
        setBackendStatus('connected');
        const ai = status?.ai;
        setAiProvider(ai?.provider || '');
        if (ai?.enabled === false) setAiStatus('disabled');
        else if (ai?.reachable && ai?.modelAvailable) setAiStatus('active');
        else if (ai?.enabled) setAiStatus('degraded');
        else setAiStatus('unknown');

        const intel = status?.threatIntel;
        const configured = Boolean(intel?.googleSafeBrowsingConfigured || intel?.virusTotalConfigured);
        setThreatIntelStatus(configured ? 'ready' : 'missing');
      } catch {
        try {
          await getBackendHealth();
          if (!active) return;
          setBackendStatus('connected');
          setAiStatus('unknown');
          setThreatIntelStatus('checking');
        } catch {
          if (!active) return;
          setBackendStatus('error');
          setAiStatus('unknown');
          setThreatIntelStatus('error');
        }
      }
    }
    ping();
    const id = setInterval(ping, 8000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const backgroundAccent = 'from-cyan-500/10 via-violet-500/10 to-emerald-500/10';

  async function handleScan({ tab, input: payload, file, emailMeta }) {
    setLoading(true);
    setError('');
    try {
      let data;
      if (tab === 'url') data = await scanUrl(payload);
      else if (tab === 'email') data = await scanEmail(emailMeta || { body: payload });
      else if (tab === 'upload') data = await scanFile(file);
      else data = await scanText(payload);

      if (Array.isArray(data?.reasons) && data.reasons.length > 0 && !aiProvider) {
        setAiStatus(isAiDegraded(data.reasons) ? 'degraded' : 'active');
      }

      setHistoryRefreshKey((k) => k + 1);

      const normalizedInput = typeof payload === 'string' ? payload.trim() : '';
      const reportSeed =
        tab === 'upload'
          ? `File: ${file?.name || 'uploaded-file'}\nSummary: ${data?.summary || ''}`
          : tab === 'email'
            ? [emailMeta?.sender ? `From: ${emailMeta.sender}` : '', emailMeta?.subject ? `Subject: ${emailMeta.subject}` : '', normalizedInput]
                .filter(Boolean)
                .join('\n')
            : normalizedInput;

      const targetRoute = data?.scanId ? `/report/${data.scanId}` : '/report';
      navigate(targetRoute, { state: { result: data, reportSeed, scanId: data?.scanId } });
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Scan failed. Check that the backend is running.');
    } finally {
      setLoading(false);
    }
  }

  function handlePickTemplate(val, tabName) {
    setInput(val);
    if (tabName && ['text', 'url', 'email'].includes(tabName)) {
      setActiveTab(tabName);
    }
    setWorkspaceTab('scanner');
  }

  function handleViewHistoryReport(row) {
    if (row?.id) {
      navigate(`/report/${row.id}`, {
        state: row.result ? { result: row.result, reportSeed: row.input, scanId: row.id } : undefined
      });
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-dvh bg-slate-950 text-slate-100 selection:bg-cyan-500/30"
    >
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`absolute -top-24 left-1/2 h-[40rem] w-[60rem] -translate-x-1/2 rounded-full bg-gradient-to-r ${backgroundAccent} blur-[120px] transition-colors duration-1000`}
        />
        <div className="absolute bottom-0 right-[-10rem] h-96 w-96 rounded-full bg-gradient-to-tr from-slate-700/10 to-violet-500/10 blur-[100px]" />
      </div>

      <Header
        backendStatus={backendStatus}
        aiStatus={aiStatus}
        aiProvider={aiProvider}
        threatIntelStatus={threatIntelStatus}
      />

      <main className="relative mx-auto max-w-7xl px-6 pb-20 pt-8">
        {/* Welcome & Workspace Switcher */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {isAuthenticated ? `Welcome back, ${user?.name}` : 'Analyze Any Threat Instantly'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Paste a suspicious message, URL, email, or upload a document for explainable risk scoring.
            </p>
          </div>

          <div className="inline-flex rounded-2xl bg-slate-900/70 p-1 ring-1 ring-slate-800">
            <button
              type="button"
              onClick={() => setWorkspaceTab('scanner')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                workspaceTab === 'scanner'
                  ? 'bg-gradient-to-r from-cyan-400 to-violet-400 text-slate-950 shadow-glow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radar className="h-3.5 w-3.5" />
              Scanner &amp; History
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceTab('community')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                workspaceTab === 'community'
                  ? 'bg-gradient-to-r from-cyan-400 to-violet-400 text-slate-950 shadow-glow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Community Feed
            </button>
          </div>
        </div>

        {/* Security Stats Strip */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={Activity} label={isAuthenticated ? 'Your Total Scans' : 'Public Scans'} value={stats.totalScans} tone="cyan" />
          <StatCard
            icon={ShieldAlert}
            label="Threats Flagged"
            value={Number(stats.dangerousCount || 0) + Number(stats.suspiciousCount || 0)}
            tone="rose"
          />
          <StatCard icon={ShieldCheck} label="Safe Verified" value={stats.safeCount || 0} tone="emerald" />
          <StatCard
            icon={Bookmark}
            label={isAuthenticated ? 'Saved Reports' : 'Avg Risk Score'}
            value={isAuthenticated ? stats.bookmarkedCount || 0 : `${stats.avgScore || 0}/100`}
            tone="amber"
          />
        </div>

        {workspaceTab === 'community' ? (
          <ThreatsPanel />
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-7">
              <Scanner
                onScan={handleScan}
                loading={loading}
                error={error}
                value={input}
                onChange={setInput}
                activeTab={activeTab}
                onTabChange={setActiveTab}
              />

              <QuickTemplates onPick={handlePickTemplate} />
            </div>

            <div className="space-y-8 lg:col-span-5">
              <HistoryPanel
                refreshKey={historyRefreshKey}
                onPick={handlePickTemplate}
                onViewReport={handleViewHistoryReport}
                onStatsChange={refreshStats}
              />
            </div>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2 }}
          className="mt-14 max-w-5xl mx-auto"
        >
          <HowItWorks />
        </motion.div>

        <footer className="mt-16 border-t border-slate-800/50 pt-8 text-center text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center gap-3 mb-2">
            <span className="flex items-center gap-1.5 ring-1 ring-slate-800 px-3 py-1 rounded-full">
              <div className={`h-1.5 w-1.5 rounded-full ${backendStatus === 'connected' ? 'bg-cyan-400' : 'bg-rose-400'}`} />
              Node.js Backend {backendStatus === 'connected' ? 'Connected' : 'Offline'}
            </span>
            <span className="flex items-center gap-1.5 ring-1 ring-slate-800 px-3 py-1 rounded-full">
              <div className={`h-1.5 w-1.5 rounded-full ${aiStatus === 'active' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
              {aiProvider === 'gemini'
                ? 'Gemini 2.5 Flash AI'
                : aiStatus === 'active'
                  ? 'Local Ollama LLM Connected'
                  : 'Rule Engine Fallback Mode'}
            </span>
          </div>
          RealityCheck AI &bull; Version 1.1.0 &bull; 2026
        </footer>
      </main>
    </motion.div>
  );
}
