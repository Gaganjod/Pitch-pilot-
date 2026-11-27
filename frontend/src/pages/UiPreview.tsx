import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cpu,
  Crown,
  FileText,
  Flame,
  Layers,
  Mail,
  Plus,
  Rocket,
  Send,
  Settings as SettingsIcon,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Users,
} from 'lucide-react';
import { AmbientBackground } from '../components/ambient/AmbientBackground';
import { Glass } from '../components/glass/Glass';
import { ArcGauge } from '../components/visual/ArcGauge';
import { PipelineFunnel } from '../components/visual/PipelineFunnel';
import { BrandLogo } from '../components/BrandLogo';
import { APP_CONFIG } from '../config/app';

type PreviewTab = 'overview' | 'campaigns' | 'outbox' | 'resumes' | 'settings' | 'billing';

export const UiPreview: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PreviewTab>('overview');
  const [selectedSampleIdx, setSelectedSampleIdx] = useState(0);

  const sampleEmails = [
    {
      name: 'Maya Lin',
      email: 'maya@novastack.io',
      company: 'NovaStack',
      role: 'VP of Engineering',
      subject: 'Scaling distributed ingestion & backend latency at NovaStack',
      body: `Hi Maya,\n\nI noticed NovaStack recently rolled out real-time stream workers. In my recent distributed TypeScript & PostgreSQL pipeline work, I reduced p99 worker latency by 42% using idempotent queue batching.\n\nI attached my concise 1-page resume below in case your infrastructure team has room for a backend-focused engineer this quarter.\n\nBest regards,\nAlex Morgan`,
    },
    {
      name: 'Rohan Mehta',
      email: 'rohan@orbitalcloud.dev',
      company: 'Orbital Cloud',
      role: 'Founder & CEO',
      subject: 'Full-stack product engineering for Orbital Cloud',
      body: `Hi Rohan,\n\nBig fan of Orbital Cloud's multi-region preview workflow. I've shipped production SaaS dashboards in React, TypeScript, and Node/Prisma with built-in OAuth integrations and background engines.\n\nWould love to connect for 10 minutes if you're hiring Founding Engineers.\n\nBest,\nAlex Morgan`,
    },
  ];

  const activeDraft = sampleEmails[selectedSampleIdx];

  const navItems: { id: PreviewTab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: Sparkles },
    { id: 'campaigns', label: 'Campaigns', icon: Layers },
    { id: 'outbox', label: 'Review Emails', icon: Mail },
    { id: 'resumes', label: 'Resumes', icon: FileText },
    { id: 'settings', label: 'Settings & Safety', icon: SettingsIcon },
    { id: 'billing', label: 'Billing & Plans', icon: Crown },
  ];

  return (
    <div className="min-h-screen text-zinc-100 font-sans selection:bg-violet-500/30">
      <AmbientBackground />

      {/* Sidebar */}
      <aside className="fixed top-0 left-0 bottom-0 z-40 hidden lg:block w-72 p-3.5">
        <div className="h-full flex flex-col glass-surface rounded-3xl overflow-hidden">
          <div className="px-4 py-4 flex items-center justify-between border-b border-white/[0.07]">
            <Link to="/">
              <BrandLogo size="sm" subtitle="UI Preview" />
            </Link>
          </div>

          <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
              Interactive UI Screens
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all cursor-pointer ${
                    active
                      ? 'text-white bg-violet-500/15 border border-violet-500/35 shadow-[0_8px_24px_-8px_rgba(139,92,246,0.4)]'
                      : 'text-zinc-400 border border-transparent hover:text-zinc-100 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className={`w-[18px] h-[18px] ${active ? 'text-violet-300' : 'text-zinc-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 border-t border-white/[0.07] space-y-2 bg-zinc-950/40">
            <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate font-mono">demo@pitchpilot.app (Sample)</span>
            </div>
            <Link
              to="/"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Landing Page
            </Link>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-72 flex flex-col min-h-screen">
        <div className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full space-y-6">
          {/* Header Pill */}
          <header className="glass-pill rounded-2xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.05] border border-white/10 text-xs font-semibold text-zinc-200"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Landing
              </Link>
              <span className="hidden sm:inline-block w-1.5 h-5 rounded-full bg-gradient-to-b from-violet-400 to-indigo-500" />
              <h1 className="text-base sm:text-lg font-display font-bold text-white">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                Sample UI Showcase
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 lg:hidden">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                    activeTab === item.id ? 'bg-violet-600 text-white' : 'bg-white/[0.05] text-zinc-400'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Gmail Connected · Demo Mode</span>
            </div>
          </header>

          {/* Screen 1: Overview */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-display font-extrabold text-white">
                    You have{' '}
                    <span className="text-violet-400 underline decoration-violet-500/40 decoration-2 underline-offset-4">
                      14 emails
                    </span>{' '}
                    queued or awaiting review.
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400">
                    Monitor daily Gmail warmup quota, review personalized pitches, and launch throttled campaigns.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('campaigns')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 cursor-pointer"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  Inspect Campaigns UI
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <Glass variant="strong" radius="outer" className="lg:col-span-4 p-6 flex flex-col items-center justify-between gap-4">
                  <div className="w-full flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                      Daily Safety Quota
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold text-violet-300">
                      Week 3 Warmup
                    </span>
                  </div>
                  <ArcGauge value={38} max={50} label="Sent Today" sublabel="Warmup Week 3" />
                  <div className="w-full grid grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.07] text-left">
                    <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-white/[0.06]">
                      <div className="text-[10px] text-zinc-500 uppercase font-bold">Delay Window</div>
                      <div className="text-xs font-mono font-semibold text-zinc-200 mt-0.5">300s – 900s</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-zinc-950/60 border border-white/[0.06]">
                      <div className="text-[10px] text-zinc-500 uppercase font-bold">Remaining</div>
                      <div className="text-xs font-mono font-semibold text-emerald-300 mt-0.5">12 emails left</div>
                    </div>
                  </div>
                </Glass>

                <div className="lg:col-span-8 flex flex-col gap-5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    {[
                      { label: 'Contacts Loaded', val: 184, icon: Users },
                      { label: 'Total Dispatched', val: 142, icon: Send },
                      { label: 'Awaiting Review', val: 14, icon: Clock },
                      { label: 'Active Queues', val: 2, icon: Activity },
                    ].map((tile) => {
                      const Icon = tile.icon;
                      return (
                        <Glass key={tile.label} variant="surface" radius="inner" interactive className="p-4 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                              {tile.label}
                            </span>
                            <div className="w-7 h-7 rounded-lg bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-300">
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                          </div>
                          <div className="text-2xl font-mono font-extrabold text-white">{tile.val}</div>
                        </Glass>
                      );
                    })}
                  </div>

                  <Glass variant="surface" radius="outer" className="p-5 sm:p-6 flex-1">
                    <h3 className="text-sm font-display font-bold text-white mb-3">Outreach Pipeline</h3>
                    <PipelineFunnel contactsCount={184} draftsCount={168} reviewCount={14} sentCount={142} />
                  </Glass>
                </div>
              </div>
            </div>
          )}

          {/* Screen 2: Campaigns */}
          {activeTab === 'campaigns' && (
            <div className="space-y-5 animate-fade-in">
              <Glass variant="surface" radius="outer" className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-display font-bold text-white">Campaigns Workbench</h2>
                  <p className="text-xs text-zinc-400">Manage AI generation, sequential queues, and contact imports.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('outbox')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Campaign
                </button>
              </Glass>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  {
                    name: 'Q2 Staff & Senior Backend Outreach',
                    status: 'SENDING',
                    sent: 48,
                    total: 64,
                    resume: 'FullStack_Resume_2026.pdf',
                  },
                  {
                    name: 'Seed-Stage Startup Founders List',
                    status: 'PAUSED',
                    sent: 94,
                    total: 120,
                    resume: 'Founding_Engineer_CV.pdf',
                  },
                ].map((c) => (
                  <Glass key={c.name} variant="strong" radius="outer" className="p-6 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-display font-bold text-white">{c.name}</h3>
                        <p className="text-xs text-zinc-400 font-mono mt-1">{c.resume}</p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          c.status === 'SENDING'
                            ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                            : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-mono text-zinc-400">
                        <span>{c.sent} / {c.total} sent</span>
                        <span>{Math.round((c.sent / c.total) * 100)}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400"
                          style={{ width: `${Math.round((c.sent / c.total) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </Glass>
                ))}
              </div>

              <Glass variant="surface" radius="outer" className="p-5 flex items-center gap-3 text-xs text-zinc-300">
                <Terminal className="w-4 h-4 text-violet-400 shrink-0" />
                <span>Live Telemetry: Next email scheduled for dispatch in 4m 18s (safe warmup window active).</span>
              </Glass>
            </div>
          )}

          {/* Screen 3: Outbox Review */}
          {activeTab === 'outbox' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-in">
              <Glass variant="surface" radius="outer" className="lg:col-span-4 p-4 space-y-2.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-1">
                  Review Queue (2 Sample)
                </div>
                {sampleEmails.map((em, i) => (
                  <button
                    key={em.email}
                    type="button"
                    onClick={() => setSelectedSampleIdx(i)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      i === selectedSampleIdx
                        ? 'bg-violet-500/15 border-violet-500/40'
                        : 'bg-zinc-950/60 border-white/[0.07]'
                    }`}
                  >
                    <div className="text-xs font-bold text-white">{em.name}</div>
                    <div className="text-[11px] font-mono text-zinc-400">{em.email}</div>
                    <div className="text-[10px] text-zinc-500 mt-1">{em.role} · {em.company}</div>
                  </button>
                ))}
              </Glass>

              <Glass variant="strong" radius="outer" className="lg:col-span-8 p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <div>
                    <h3 className="text-base font-display font-bold text-white">{activeDraft.name}</h3>
                    <p className="text-xs font-mono text-zinc-400">{activeDraft.email}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-500/15 border border-violet-500/30 text-xs font-semibold text-violet-200">
                    <Cpu className="w-3.5 h-3.5" />
                    AI Generated
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-semibold text-zinc-100">
                  {activeDraft.subject}
                </div>
                <pre className="p-4 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono text-zinc-200 whitespace-pre-wrap leading-relaxed">
                  {activeDraft.body}
                </pre>
              </Glass>
            </div>
          )}

          {/* Screen 4: Resumes */}
          {activeTab === 'resumes' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in">
              {[
                { name: 'FullStack_Resume_2026.pdf', desc: 'Distributed backend, TypeScript & PostgreSQL highlights', isDefault: true },
                { name: 'Founding_Engineer_CV.pdf', desc: 'Product engineering, SaaS architectures & growth systems', isDefault: false },
              ].map((r) => (
                <Glass
                  key={r.name}
                  variant="surface"
                  radius="outer"
                  className={`p-5 flex items-center justify-between gap-4 ${r.isDefault ? 'border-violet-500/45' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">{r.name}</h3>
                        {r.isDefault && (
                          <span className="px-2 py-0.5 rounded-full bg-violet-500/20 border border-violet-500/35 text-[10px] font-bold text-violet-300">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">{r.desc}</p>
                    </div>
                  </div>
                  <Trash2 className="w-4 h-4 text-zinc-500" />
                </Glass>
              ))}
            </div>
          )}

          {/* Screen 5: Settings */}
          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 animate-fade-in">
              <Glass variant="strong" radius="outer" className="p-6 space-y-3">
                <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Step 01 · Send-Only Gmail OAuth</span>
                </div>
                <h3 className="text-base font-display font-bold text-white">Direct Google Authorization</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  {APP_CONFIG.appName} connects strictly with `gmail.send` and encrypts OAuth refresh tokens with AES-256-CBC.
                </p>
              </Glass>

              <Glass variant="surface" radius="outer" className="p-6 space-y-3">
                <div className="flex items-center gap-2 text-violet-300 text-xs font-bold uppercase tracking-wider">
                  <Flame className="w-4 h-4" />
                  <span>Step 02 · Warmup &amp; Delays</span>
                </div>
                <h3 className="text-base font-display font-bold text-white">Automated Inbox Ramp</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Randomized 5–15 minute intervals with weekly daily-quota ramp keep deliverability high.
                </p>
              </Glass>
            </div>
          )}

          {/* Screen 6: Billing */}
          {activeTab === 'billing' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-fade-in">
              {[
                { title: 'Monthly Starter', price: '₹299', cycle: '/ month' },
                { title: '6-Month Growth', price: '₹1,599', cycle: '/ 6 months', highlight: true },
                { title: 'Annual Pro', price: '₹2,999', cycle: '/ year' },
              ].map((tier) => (
                <Glass
                  key={tier.title}
                  variant={tier.highlight ? 'strong' : 'surface'}
                  radius="outer"
                  className={`p-6 space-y-4 ${tier.highlight ? 'border-2 border-violet-500/60' : ''}`}
                >
                  <div className="text-sm font-bold text-white">{tier.title}</div>
                  <div className="text-3xl font-display font-extrabold text-white">
                    {tier.price} <span className="text-xs font-normal text-zinc-400">{tier.cycle}</span>
                  </div>
                  <div className="text-xs text-zinc-400">
                    Unlimited campaigns, Grok AI personalization, and Chrome Extractor integration.
                  </div>
                </Glass>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
