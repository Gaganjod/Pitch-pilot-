import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Layers,
  Mail,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Sparkles,
  Terminal,
  Users,
  XCircle,
} from 'lucide-react';
import { Glass } from '../components/glass/Glass';
import { ArcGauge } from '../components/visual/ArcGauge';
import { PipelineFunnel } from '../components/visual/PipelineFunnel';
import { Campaign, EmailHistory, Log, QuotaStats } from '../types';

interface DashboardProps {
  isPaid: boolean;
  user: {
    id: number;
    email: string | null;
    role: string;
    paid: boolean;
    plan: string | null;
    paidUntil: string | null;
  } | null;
  onPaymentSuccess: (token: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, isPaid }) => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [history, setHistory] = useState<EmailHistory[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [todaySentCount, setTodaySentCount] = useState<number>(0);
  const [quotaStats, setQuotaStats] = useState<QuotaStats | null>(null);
  const [delayRange, setDelayRange] = useState<{ min: number; max: number }>({
    min: 300,
    max: 900,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [campaignFilter, setCampaignFilter] = useState<'ALL' | 'SENDING' | 'DRAFT' | 'PAUSED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activityTab, setActivityTab] = useState<'DISPATCHES' | 'LOGS'>('DISPATCHES');

  const containerRef = useRef<HTMLDivElement>(null);

  const fetchStats = async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    setFetchError(null);

    try {
      const [statsRes, settingsRes] = await Promise.allSettled([
        fetch('/api/campaigns/dashboard-stats'),
        fetch('/api/settings'),
      ]);

      if (settingsRes.status === 'fulfilled' && settingsRes.value.ok) {
        try {
          const settingsData = await settingsRes.value.json();
          if (settingsData.quotaStats) {
            setQuotaStats(settingsData.quotaStats);
          }
          if (settingsData.delayMin || settingsData.delayMax) {
            setDelayRange({
              min: settingsData.delayMin || 300,
              max: settingsData.delayMax || 900,
            });
          }
        } catch (e) {
          console.warn('[Dashboard] Could not parse settings response:', e);
        }
      }

      if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
        const data = await statsRes.value.json();
        setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
        setLogs(Array.isArray(data.logs) ? data.logs : []);
        if (Array.isArray(data.history)) {
          setHistory(data.history);
        } else if (Array.isArray(data.recentHistory)) {
          setHistory(data.recentHistory);
        }
        if (typeof data.todaySentCount === 'number') {
          setTodaySentCount(data.todaySentCount);
        }
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      const [campRes, histRes, logsRes] = await Promise.all([
        fetch('/api/campaigns'),
        fetch('/api/history'),
        fetch('/api/logs?limit=8'),
      ]);

      const campData = campRes.ok ? await campRes.json() : [];
      const histData = histRes.ok ? await histRes.json() : [];
      const logsData = logsRes.ok ? await logsRes.json() : [];

      setCampaigns(
        Array.isArray(campData)
          ? campData
          : campData?.campaigns && Array.isArray(campData.campaigns)
          ? campData.campaigns
          : []
      );
      setHistory(
        Array.isArray(histData)
          ? histData
          : histData?.history && Array.isArray(histData.history)
          ? histData.history
          : []
      );
      setLogs(
        Array.isArray(logsData)
          ? logsData
          : logsData?.logs && Array.isArray(logsData.logs)
          ? logsData.logs
          : []
      );
    } catch (err) {
      console.warn('[Dashboard] Data fetch error:', err);
      setFetchError('Unable to reach workspace server. Tap refresh to retry.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    const interval = setInterval(() => fetchStats(false), 20000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isLoading || !containerRef.current) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.bento-reveal', {
        y: 14,
        opacity: 0,
        duration: 0.5,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'all',
      });
    });
    return () => mm.revert();
  }, [isLoading]);

  const safeCampaigns = Array.isArray(campaigns) ? campaigns : [];
  const safeHistory = Array.isArray(history) ? history : [];
  const safeLogs = Array.isArray(logs) ? logs : [];

  const totalContacts = safeCampaigns.reduce((acc, c) => acc + (c.metrics?.total || 0), 0);
  const totalSent = safeCampaigns.reduce((acc, c) => acc + (c.metrics?.sent || 0), 0);
  const totalFailed = safeCampaigns.reduce((acc, c) => acc + (c.metrics?.failed || 0), 0);
  const totalReady = safeCampaigns.reduce((acc, c) => acc + (c.metrics?.ready || 0), 0);
  const totalPending = safeCampaigns.reduce(
    (acc, c) =>
      acc +
      (c.metrics?.pending || 0) +
      (c.metrics?.generating || 0) +
      (c.metrics?.ready || 0),
    0
  );
  const totalDrafts = safeCampaigns.reduce(
    (acc, c) => acc + (c.metrics?.ready || 0) + (c.metrics?.sent || 0),
    0
  );

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const effectiveTodaySent =
    safeHistory.length > 0
      ? safeHistory.filter((h) => {
          const sentDate = new Date(h.sentAt);
          return h.status === 'SENT' && sentDate >= startOfToday;
        }).length
      : quotaStats?.sentInLast24h ?? todaySentCount;

  const dailyLimit = quotaStats?.effectiveLimit || 50;
  const activeSendingCount = safeCampaigns.filter((c) => c.status === 'SENDING').length;

  const filteredCampaigns = useMemo(() => {
    return safeCampaigns.filter((c) => {
      const matchesFilter = campaignFilter === 'ALL' || c.status === campaignFilter;
      const matchesSearch =
        searchQuery === '' ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesFilter && matchesSearch;
    });
  }, [safeCampaigns, campaignFilter, searchQuery]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[55vh] gap-3 text-zinc-400">
        <div className="w-8 h-8 rounded-full border-2 border-zinc-800 border-t-violet-500 animate-spin" />
        <span className="text-xs font-mono uppercase tracking-wider text-zinc-500">
          Loading Command Center...
        </span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Greeting & Command Bar */}
      <div className="bento-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            <span>
              {user?.email ? `${user.email.split('@')[0]}'s Workspace` : 'Workspace Overview'}
              {!isPaid ? ' · Trial Mode' : ''}
            </span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-white">
            {totalPending > 0 ? (
              <>
                You have{' '}
                <span className="text-violet-400 underline decoration-violet-500/40 decoration-2 underline-offset-4">
                  {totalPending} emails
                </span>{' '}
                queued or awaiting review.
              </>
            ) : (
              <>
                Outreach pipeline is{' '}
                <span className="text-emerald-400 underline decoration-emerald-500/40 decoration-2 underline-offset-4">
                  all caught up
                </span>{' '}
                for today.
              </>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Monitor daily Gmail warmup quota, review personalized pitches, and launch throttled campaigns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => fetchStats(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-violet-400' : ''}`} />
            Refresh
          </button>

          <Link
            to="/outbox"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-100 transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-violet-400" />
            Review Outbox ({totalReady})
          </Link>

          <Link
            to="/campaigns"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all"
          >
            <Rocket className="w-3.5 h-3.5" />
            New Campaign
          </Link>
        </div>
      </div>

      {fetchError && (
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-200 flex items-center justify-between text-xs">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={() => fetchStats(true)}
            className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Bento Row: Quota Gauge + KPI / Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Daily Quota Gauge Card */}
        <Glass
          variant="strong"
          radius="outer"
          className="bento-reveal lg:col-span-4 p-6 flex flex-col items-center justify-between text-center gap-4"
        >
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Daily Safety Quota
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                quotaStats?.isWarmup
                  ? 'bg-violet-500/15 border border-violet-500/30 text-violet-300'
                  : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
              }`}
            >
              {quotaStats?.isWarmup ? `Week ${quotaStats.warmupWeek || 1}` : 'Standard'}
            </span>
          </div>

          <ArcGauge
            value={effectiveTodaySent}
            max={dailyLimit}
            label="Sent Today"
            sublabel={quotaStats?.isWarmup ? `Warmup Week ${quotaStats.warmupWeek || 1}` : 'daily safe cap'}
          />

          <div className="w-full grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.07] text-left">
            <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-white/[0.06]">
              <div className="text-[10px] text-zinc-500 uppercase font-bold">Delay Range</div>
              <div className="text-xs font-mono font-semibold text-zinc-200 mt-0.5">
                {delayRange.min}s – {delayRange.max}s
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-white/[0.06]">
              <div className="text-[10px] text-zinc-500 uppercase font-bold">Remaining</div>
              <div className="text-xs font-mono font-semibold text-emerald-300 mt-0.5">
                {Math.max(0, dailyLimit - effectiveTodaySent)} emails left
              </div>
            </div>
          </div>
        </Glass>

        {/* Right Side: 4 Stat Tiles + Pipeline Funnel */}
        <div className="bento-reveal lg:col-span-8 flex flex-col gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {[
              {
                label: 'Contacts Loaded',
                val: totalContacts,
                icon: Users,
                tone: 'text-violet-300 bg-violet-500/15 border-violet-500/25',
              },
              {
                label: 'Total Dispatched',
                val: totalSent,
                icon: Send,
                tone: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/25',
              },
              {
                label: 'Awaiting Review',
                val: totalReady,
                icon: Clock,
                tone: 'text-amber-300 bg-amber-500/15 border-amber-500/25',
              },
              {
                label: 'Active Queues',
                val: activeSendingCount,
                sub: totalFailed > 0 ? `${totalFailed} failed` : 'Healthy',
                icon: Activity,
                tone: 'text-indigo-300 bg-indigo-500/15 border-indigo-500/25',
              },
            ].map((tile) => {
              const Icon = tile.icon;
              return (
                <Glass key={tile.label} variant="surface" radius="inner" interactive className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      {tile.label}
                    </span>
                    <div className={`w-7 h-7 rounded-lg border flex items-center justify-center ${tile.tone}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-white">{tile.val}</div>
                  {tile.sub && <div className="text-[10px] font-mono text-zinc-500">{tile.sub}</div>}
                </Glass>
              );
            })}
          </div>

          <Glass variant="surface" radius="outer" className="p-5 sm:p-6 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-display font-bold text-white">Outreach Pipeline</h3>
                <p className="text-[11px] text-zinc-400">
                  Conversion across every stage from contact import to final inbox delivery
                </p>
              </div>
              <Link
                to="/campaigns"
                className="text-xs font-semibold text-violet-300 hover:text-violet-200 inline-flex items-center gap-1"
              >
                Manage <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <PipelineFunnel
              contactsCount={totalContacts}
              draftsCount={totalDrafts}
              reviewCount={totalPending}
              sentCount={totalSent}
            />
          </Glass>
        </div>
      </div>

      {/* Bottom Row: Campaigns List + Live Telemetry */}
      <div className="bento-reveal grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Campaigns Card */}
        <Glass variant="surface" radius="outer" className="lg:col-span-7 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-violet-400" />
              <h3 className="text-base font-display font-bold text-white">Campaigns</h3>
              <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-[10px] font-mono text-zinc-400">
                {safeCampaigns.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter campaigns..."
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500 w-40 sm:w-44"
                />
              </div>

              <div className="flex rounded-xl bg-zinc-950/80 border border-white/8 p-0.5">
                {(['ALL', 'SENDING', 'DRAFT', 'PAUSED'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setCampaignFilter(tab)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                      campaignFilter === tab
                        ? 'bg-violet-600 text-white'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredCampaigns.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-white/10 rounded-2xl">
              <p className="text-xs font-semibold text-zinc-300">No campaigns match this filter</p>
              <Link
                to="/campaigns"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-300 hover:text-violet-200"
              >
                Create your first campaign <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredCampaigns.slice(0, 5).map((camp) => {
                const sent = camp.metrics?.sent || 0;
                const total = camp.metrics?.total || 0;
                const pct = total > 0 ? Math.round((sent / total) * 100) : 0;

                return (
                  <Link
                    key={camp.id}
                    to="/campaigns"
                    className="block p-4 rounded-2xl bg-zinc-950/60 border border-white/[0.07] hover:border-violet-500/35 transition-all"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-zinc-100 truncate">{camp.name}</div>
                        <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                          {camp.description || `${total} contacts in pipeline`}
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                          camp.status === 'SENDING'
                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                            : camp.status === 'PAUSED'
                            ? 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                            : camp.status === 'COMPLETED'
                            ? 'bg-violet-500/15 border border-violet-500/30 text-violet-300'
                            : 'bg-white/[0.06] border border-white/10 text-zinc-400'
                        }`}
                      >
                        {camp.status}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1">
                      <div className="flex justify-between text-[10px] font-mono text-zinc-400">
                        <span>
                          {sent} / {total} sent
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Glass>

        {/* Live Telemetry Feed */}
        <Glass variant="surface" radius="outer" className="lg:col-span-5 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-violet-400" />
              <h3 className="text-base font-display font-bold text-white">Recent Activity</h3>
            </div>

            <div className="flex rounded-xl bg-zinc-950/80 border border-white/8 p-0.5">
              {(['DISPATCHES', 'LOGS'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActivityTab(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                    activityTab === tab
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {activityTab === 'DISPATCHES' ? (
            safeHistory.length === 0 ? (
              <div className="py-10 text-center text-xs text-zinc-500 border border-dashed border-white/10 rounded-2xl">
                No email dispatches recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {safeHistory.slice(0, 6).map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl bg-zinc-950/60 border border-white/[0.06] flex items-start justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-100 truncate">
                        {h.subject}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500 truncate mt-0.5">
                        {h.contact?.email || `Contact #${h.contactId}`}
                      </div>
                    </div>
                    {h.status === 'SENT' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                    )}
                  </div>
                ))}
              </div>
            )
          ) : safeLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 border border-dashed border-white/10 rounded-2xl">
              No recent system logs.
            </div>
          ) : (
            <div className="space-y-2">
              {safeLogs.slice(0, 6).map((l) => (
                <div
                  key={l.id}
                  className="p-3 rounded-xl bg-zinc-950/60 border border-white/[0.06] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span
                      className={
                        l.level === 'ERROR'
                          ? 'text-rose-400 font-bold'
                          : l.level === 'WARN'
                          ? 'text-amber-400 font-bold'
                          : 'text-violet-300 font-bold'
                      }
                    >
                      {l.source}
                    </span>
                    <span className="text-zinc-500">
                      {new Date(l.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="text-zinc-300 leading-snug">{l.message}</div>
                </div>
              ))}
            </div>
          )}
        </Glass>
      </div>
    </div>
  );
};
