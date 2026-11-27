import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  Globe,
  KeyRound,
  LogOut,
  Mail,
  Plus,
  Puzzle,
  Save,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { QuotaStats, Resume, Settings as SettingsType } from '../types';
import { GoogleVerificationModal } from '../components/GoogleVerificationModal';
import { Glass } from '../components/glass/Glass';
import { APP_CONFIG } from '../config/app';

interface SettingsProps {
  gmailStatus: { connected: boolean; email?: string } | null;
  onRefreshGmailStatus: () => void;
  isPaid?: boolean;
  currentUser?: {
    id: number;
    email: string | null;
    role: string;
    paid: boolean;
    plan: string | null;
    paidUntil: string | null;
    trialEndsAt: string | null;
    createdAt: string;
  } | null;
}

const copyToClipboard = async (text: string): Promise<boolean> => {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // fallback below
    }
  }
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textArea);
    return ok;
  } catch {
    return false;
  }
};

export const Settings: React.FC<SettingsProps> = ({
  gmailStatus,
  onRefreshGmailStatus,
}) => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [quotaStats, setQuotaStats] = useState<QuotaStats | null>(null);

  // Extension token & handshake state
  const [extensionToken, setExtensionToken] = useState('');
  const [copiedToken, setCopiedToken] = useState(false);
  const [showExtensionKey, setShowExtensionKey] = useState(false);
  const [isExtensionDone, setIsExtensionDone] = useState<boolean>(() => {
    return localStorage.getItem('outreach_extension_done') === 'true';
  });

  // Test email modal state
  const [showTestModal, setShowTestModal] = useState(false);
  const [testTo, setTestTo] = useState('');
  const [testSubject, setTestSubject] = useState(`${APP_CONFIG.appName} — Test Email`);
  const [testBody, setTestBody] = useState(
    'Hi,\n\nThis is a quick test email to verify that my Gmail connection and resume attachment are working properly.\n\nBest regards,\nPitchPilot Workspace'
  );
  const [testResumeId, setTestResumeId] = useState<number | null>(null);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testMessage, setTestMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Blocklist chips
  const [newBlockEntry, setNewBlockEntry] = useState('');
  const [blockList, setBlockList] = useState<string[]>([]);
  const [showCustomPacing, setShowCustomPacing] = useState(false);

  const isConnected = !!gmailStatus?.connected;
  const isStep2Active = isConnected && !isExtensionDone;
  const areOtherSettingsDulled = !isConnected || !isExtensionDone;

  const { register, handleSubmit, reset, setValue, watch, getValues } =
    useForm<SettingsType>({
      defaultValues: {
        delayMin: 300,
        delayMax: 900,
        maxDailyLimit: 50,
        technicalFilter: true,
        enableWarmup: true,
      },
    });

  const isLoadedRef = useRef(false);
  const saveTimeoutRef = useRef<any>(null);
  const initialDataRef = useRef<SettingsType | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const maxDailyLimit = watch('maxDailyLimit') || 50;
  const delayMin = watch('delayMin') ?? 300;
  const delayMax = watch('delayMax') ?? 900;
  const enableWarmup = watch('enableWarmup');
  const technicalFilter = watch('technicalFilter');
  const rawExcluded = watch('excludedEmails') || '';

  useEffect(() => {
    if (typeof rawExcluded === 'string') {
      const items = rawExcluded
        .split(/[\n,;]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      setBlockList(Array.from(new Set(items)));
    }
  }, [rawExcluded]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (
        e.data?.type === 'OUTREACH_EXTENSION_PONG' ||
        e.data?.type === 'OUTREACH_EXTENSION_AUTH_SUCCESS'
      ) {
        setIsExtensionDone(true);
        localStorage.setItem('outreach_extension_done', 'true');
      }
    };
    window.addEventListener('message', handleMessage);
    window.postMessage({ type: 'OUTREACH_EXTENSION_PING' }, '*');
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    const resolveToken = async () => {
      let t = '';
      if ((window as any).__clerkGetToken) {
        try {
          t = (await (window as any).__clerkGetToken()) || '';
        } catch {
          // ignore
        }
      }
      if (!t) {
        t = localStorage.getItem('token') || '';
      }
      setExtensionToken(t);
    };
    resolveToken();
  }, []);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [setRes, resRes] = await Promise.all([
          fetch('/api/settings'),
          fetch('/api/resumes'),
        ]);

        if (setRes.ok) {
          const data = await setRes.json();
          if (data.quotaStats) {
            setQuotaStats(data.quotaStats);
          }
          initialDataRef.current = data;
          reset(data);
          if (data.defaultResumeId) {
            setTestResumeId(data.defaultResumeId);
          }
          if (
            (data.delayMin && data.delayMin !== 300 && data.delayMin !== 120) ||
            (data.delayMax && data.delayMax !== 900 && data.delayMax !== 360)
          ) {
            setShowCustomPacing(true);
          }
          isLoadedRef.current = true;
        }

        if (resRes.ok) {
          const resumesData = await resRes.json();
          const list = Array.isArray(resumesData)
            ? resumesData
            : resumesData?.resumes && Array.isArray(resumesData.resumes)
            ? resumesData.resumes
            : [];
          setResumes(list);
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    };

    loadData();
  }, [reset]);

  useEffect(() => {
    if (!containerRef.current) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.settings-reveal', {
        y: 12,
        opacity: 0,
        duration: 0.45,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'all',
      });
    });
    return () => mm.revert();
  }, []);

  const triggerAutoSave = (formData?: Partial<SettingsType>) => {
    if (!isLoadedRef.current) return;
    if (areOtherSettingsDulled) return;

    setIsSaving(true);
    setSaveSuccess(false);

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        const formValues = getValues();
        const payload = {
          ...(initialDataRef.current || {}),
          ...formValues,
          ...(formData || {}),
        };
        const response = await fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (response.ok) {
          const data = await response.json();
          if (data.quotaStats) setQuotaStats(data.quotaStats);
          setSaveSuccess(true);
          setTimeout(() => setSaveSuccess(false), 2000);
        }
      } catch (err) {
        console.error('Auto-save failed:', err);
      } finally {
        setIsSaving(false);
      }
    }, 600);
  };

  useEffect(() => {
    const subscription = watch((value) => {
      if (!isLoadedRef.current) return;
      if (areOtherSettingsDulled) return;
      triggerAutoSave(value as SettingsType);
    });
    return () => {
      subscription.unsubscribe();
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [watch, areOtherSettingsDulled]);

  const onSaveSettings = async (formData: SettingsType) => {
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) throw new Error('Failed to save settings');
      const data = await response.json();
      if (data.quotaStats) {
        setQuotaStats(data.quotaStats);
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      alert(err.message || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyToken = async () => {
    let token = extensionToken;
    if (!token) {
      if ((window as any).__clerkGetToken) {
        try {
          token = (await (window as any).__clerkGetToken()) || '';
        } catch {
          // ignore
        }
      }
      if (!token) token = localStorage.getItem('token') || '';
      setExtensionToken(token);
    }
    if (!token) {
      alert('Sign-in key is still loading. Please refresh and try again.');
      return;
    }
    const ok = await copyToClipboard(token);
    if (ok) {
      setCopiedToken(true);
      setTimeout(() => setCopiedToken(false), 2500);
    } else {
      alert('Unable to copy key automatically. Please copy manually.');
    }
  };

  const handleConnectGmail = () => {
    setShowGoogleModal(true);
  };

  const executeGoogleRedirect = async () => {
    try {
      setIsRedirecting(true);
      const origin = window.location.origin;
      const res = await fetch(`/api/auth/google/url?origin=${encodeURIComponent(origin)}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error((errData as any).error || `Failed to connect (${res.status})`);
      }
      const { url } = await res.json();
      if (url && typeof url === 'string' && url.startsWith('http')) {
        window.location.href = url;
      } else {
        throw new Error('Failed to get Google sign-in link.');
      }
    } catch (err: any) {
      alert(err.message || 'OAuth redirect failed');
      setIsRedirecting(false);
    }
  };

  const handleDisconnectGmail = async () => {
    if (
      !window.confirm(
        'Are you sure you want to disconnect your Gmail account? This will pause sending until you connect again.'
      )
    )
      return;

    try {
      const res = await fetch('/api/auth/google/disconnect', { method: 'POST' });
      if (res.ok) {
        onRefreshGmailStatus();
        alert('Gmail account disconnected.');
      }
    } catch {
      alert('Failed to disconnect Gmail.');
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gmailStatus?.connected) {
      setTestMessage({ type: 'error', text: 'Please connect your Gmail account first.' });
      return;
    }
    if (!testTo) {
      setTestMessage({ type: 'error', text: 'Please enter a recipient email address.' });
      return;
    }
    setIsSendingTest(true);
    setTestMessage(null);

    try {
      const response = await fetch('/api/settings/send-test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: testTo,
          subject: testSubject,
          body: testBody,
          resumeId: testResumeId || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to send test email.');
      setTestMessage({
        type: 'success',
        text: `Test email dispatched cleanly to ${testTo}.`,
      });
    } catch (err: any) {
      setTestMessage({ type: 'error', text: err.message || 'Test send error.' });
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleAddBlockEntry = () => {
    const trimmed = newBlockEntry.trim().toLowerCase();
    if (!trimmed) return;
    if (!blockList.includes(trimmed)) {
      const updated = [...blockList, trimmed];
      setBlockList(updated);
      setValue('excludedEmails', updated.join(', '), { shouldDirty: true });
    }
    setNewBlockEntry('');
  };

  const handleRemoveBlockEntry = (itemToRemove: string) => {
    const updated = blockList.filter((item) => item !== itemToRemove);
    setBlockList(updated);
    setValue('excludedEmails', updated.join(', '), { shouldDirty: true });
  };

  return (
    <div ref={containerRef} className="space-y-6">
      {/* Header Banner */}
      <div className="settings-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
            <Sliders className="w-3.5 h-3.5 text-violet-400" />
            <span>Workspace Configuration</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-white">
            {gmailStatus?.connected ? (
              <>
                Outreach is{' '}
                <span className="text-emerald-400 underline decoration-emerald-500/40 decoration-2 underline-offset-4">
                  safely configured
                </span>{' '}
                for your account.
              </>
            ) : (
              <>
                Link your Gmail to{' '}
                <span className="text-violet-400 underline decoration-violet-500/40 decoration-2 underline-offset-4">
                  start sending
                </span>{' '}
                approved emails.
              </>
            )}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            {APP_CONFIG.appName} sends your reviewed emails directly through your personal Google account with warmup pacing.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {saveSuccess && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved
            </span>
          )}
          <button
            type="button"
            onClick={handleSubmit(onSaveSettings)}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      {/* Onboarding Row: Step 1 Gmail + Step 2 Chrome Extension */}
      <div className="settings-reveal grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Step 1: Gmail OAuth */}
        <Glass
          variant="strong"
          radius="outer"
          className={`lg:col-span-5 p-6 flex flex-col justify-between gap-5 ${
            !isConnected ? 'border-violet-500/50 shadow-[0_20px_60px_-18px_rgba(124,58,237,0.4)]' : ''
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                Step 01 · Gmail Sender
              </span>
              {isConnected ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Connected
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Action Needed
                </span>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-zinc-950/75 border border-white/[0.08] space-y-3">
              {isConnected ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-300 shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-zinc-100 truncate">
                          {gmailStatus?.email}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-500">
                          Gmail OAuth 2.0 Send-Only
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleDisconnectGmail}
                      title="Disconnect Gmail"
                      className="p-2 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 text-zinc-400 hover:text-rose-300 border border-transparent hover:border-rose-500/25 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-2 border-t border-white/[0.06] text-zinc-400">
                    <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Zero inbox read scope
                    </span>
                    {isStep2Active && (
                      <span className="text-violet-300 font-semibold flex items-center gap-1">
                        Next: Step 2 <ArrowRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Connect your Google account so campaigns can dispatch directly from your inbox with your chosen resume attached.
                  </p>
                  <button
                    type="button"
                    onClick={handleConnectGmail}
                    disabled={isRedirecting}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-bold text-white shadow-lg shadow-violet-600/30 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Globe className="w-4 h-4" />
                    <span>{isRedirecting ? 'Connecting...' : 'Connect Gmail Account'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowTestModal(true)}
            disabled={!isConnected}
            className="w-full py-2.5 px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-bold text-zinc-100 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5 text-violet-400" />
            <span>Send Test Email &amp; Verify Attachment</span>
          </button>
        </Glass>

        {/* Step 2: Chrome Extension Hub */}
        <Glass
          id="step-2-extension"
          variant="surface"
          radius="outer"
          className={`lg:col-span-7 p-6 flex flex-col justify-between gap-4 ${
            isStep2Active ? 'border-violet-500/45' : ''
          }`}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                  Step 02 · Chrome Extension
                </span>
                <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
                  <Puzzle className="w-3.5 h-3.5 text-violet-400" />
                  Lead Extractor Bridge
                </span>
              </div>

              {isExtensionDone ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[10px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" />
                  Linked
                </span>
              ) : (
                <span className="text-[11px] font-semibold text-zinc-400">
                  Optional or required for 1-click scraping
                </span>
              )}
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              Pair the {APP_CONFIG.appName} Chrome Extension to extract verified contacts from websites directly into your campaigns.
              {APP_CONFIG.extensionStoreUrl ? (
                <>
                  {' '}
                  <a
                    href={APP_CONFIG.extensionStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-violet-300 hover:underline font-semibold"
                  >
                    Install from Chrome Web Store
                  </a>
                  .
                </>
              ) : (
                <>
                  {' '}
                  Load unpacked folder <code className="px-1.5 py-0.5 rounded bg-zinc-900 border border-white/10 text-violet-300 font-mono text-[11px]">extension/dist</code> in Chrome Developer Mode.
                </>
              )}
            </p>

            {/* Manual Key Copy Box */}
            <div className="p-3.5 rounded-2xl bg-zinc-950/75 border border-white/[0.08] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-violet-400" />
                  Extension Pairing Key
                </span>
                <button
                  type="button"
                  onClick={() => setShowExtensionKey((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400 hover:text-zinc-100 cursor-pointer"
                >
                  {showExtensionKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showExtensionKey ? 'Hide key' : 'Show key'}</span>
                </button>
              </div>

              <div className="relative flex items-center gap-2">
                <input
                  type={showExtensionKey ? 'text' : 'password'}
                  readOnly
                  value={extensionToken || 'Loading session key...'}
                  className="w-full pr-24 pl-3 py-2 rounded-xl bg-black/50 border border-white/10 text-[11px] font-mono text-zinc-300 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyToken}
                  className="absolute right-1.5 top-1 bottom-1 px-3 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedToken ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <Link
              to="/extension-login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-100 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              1-Click Extension Handshake
            </Link>

            {!isExtensionDone && (
              <button
                type="button"
                onClick={() => {
                  setIsExtensionDone(true);
                  localStorage.setItem('outreach_extension_done', 'true');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-bold text-emerald-300 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Mark Step 2 Complete</span>
              </button>
            )}
          </div>
        </Glass>
      </div>

      {/* Step 3 Form: Deliverability, Warmup, Filters, Blocklist & AI Context */}
      <form
        onSubmit={handleSubmit(onSaveSettings)}
        className={`settings-reveal space-y-5 ${areOtherSettingsDulled ? 'settings-dulled-card' : ''}`}
      >
        {/* Row 1: Warmup & Technical Filter */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Warmup Schedule */}
          <Glass variant="surface" radius="outer" className="lg:col-span-7 p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                  <Flame className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-display font-bold text-white">
                    Automated Inbox Warmup
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Gradually scales daily quota across weeks to maximize inbox placement.
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  {...register('enableWarmup')}
                  className="w-4 h-4 accent-violet-500 rounded cursor-pointer"
                />
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    enableWarmup
                      ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                      : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
                  }`}
                >
                  {enableWarmup ? 'Safe Ramp' : 'Manual Cap'}
                </span>
              </label>
            </div>

            {enableWarmup && (
              <div className="grid grid-cols-3 gap-3">
                {[
                  { week: 1, label: 'Week 1', cap: '15–25 / day' },
                  { week: 2, label: 'Week 2', cap: '30–40 / day' },
                  { week: 3, label: 'Week 3+', cap: `Up to ${maxDailyLimit} / day` },
                ].map((tier) => {
                  const active =
                    tier.week < 3
                      ? (quotaStats?.warmupWeek || 1) === tier.week
                      : (quotaStats?.warmupWeek || 1) >= 3;
                  return (
                    <div
                      key={tier.label}
                      className={`p-3 rounded-2xl border ${
                        active
                          ? 'bg-violet-500/15 border-violet-500/40'
                          : 'bg-zinc-950/60 border-white/[0.06]'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        {tier.label}
                      </div>
                      <div className="text-xs font-mono font-bold text-zinc-100 mt-1">
                        {tier.cap}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Max Daily Limit
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  {...register('maxDailyLimit', { valueAsNumber: true })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Warmup Start / Day
                </label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  {...register('warmupStartLimit', { valueAsNumber: true })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Weekly Increment
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  {...register('warmupWeeklyIncrement', { valueAsNumber: true })}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          </Glass>

          {/* Dispatch Cadence & Work Filter */}
          <Glass variant="surface" radius="outer" className="lg:col-span-5 p-6 space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-violet-400" />
                  <h3 className="text-sm font-display font-bold text-white">Send Delay Window</h3>
                </div>
                <span className="text-xs font-mono text-violet-300">
                  {delayMin}s – {delayMax}s
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setValue('delayMin', 300, { shouldDirty: true });
                    setValue('delayMax', 900, { shouldDirty: true });
                    setShowCustomPacing(false);
                  }}
                  className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                    delayMin === 300 && delayMax === 900 && !showCustomPacing
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-white/20'
                  }`}
                >
                  Safe (5–15m)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setValue('delayMin', 120, { shouldDirty: true });
                    setValue('delayMax', 360, { shouldDirty: true });
                    setShowCustomPacing(false);
                  }}
                  className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                    delayMin === 120 && delayMax === 360 && !showCustomPacing
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-white/20'
                  }`}
                >
                  Balanced (2–6m)
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomPacing((p) => !p)}
                  className={`py-2 px-2.5 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                    showCustomPacing
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-zinc-950/70 border-white/10 text-zinc-300 hover:border-white/20'
                  }`}
                >
                  Custom
                </button>
              </div>

              {showCustomPacing && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-zinc-500">Min (sec)</label>
                    <input
                      type="number"
                      min={15}
                      {...register('delayMin', { valueAsNumber: true })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-zinc-500">Max (sec)</label>
                    <input
                      type="number"
                      min={30}
                      {...register('delayMax', { valueAsNumber: true })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono text-zinc-100"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-zinc-950/70 border border-white/[0.08] flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-zinc-100">
                  <Gauge className="w-4 h-4 text-violet-400" />
                  <span>Work Domains Only Filter</span>
                </div>
                <p className="text-[11px] text-zinc-400">
                  Skip free consumer domains (gmail.com, yahoo.com) automatically during outreach.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <input
                  type="checkbox"
                  {...register('technicalFilter')}
                  className="w-4 h-4 accent-violet-500 cursor-pointer"
                />
                <span className="text-[10px] font-mono text-zinc-400">
                  {technicalFilter !== false ? 'Work Only' : 'Allow All'}
                </span>
              </div>
            </div>
          </Glass>
        </div>

        {/* Row 2: Candidate / Sender Persona + Blocklist */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Sender Persona & Default Resume */}
          <Glass variant="surface" radius="outer" className="lg:col-span-7 p-6 space-y-4">
            <h3 className="text-base font-display font-bold text-white">
              Sender Profile &amp; AI Defaults
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Your Name
                </label>
                <input
                  type="text"
                  {...register('name')}
                  placeholder="Alex Morgan"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Default Resume PDF
                </label>
                <select
                  {...register('defaultResumeId', {
                    setValueAs: (v) => (v === '' ? null : Number(v)),
                  })}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="">None / Select per campaign</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Target Role / Pitch Focus
                </label>
                <input
                  type="text"
                  {...register('preferredRole')}
                  placeholder="Senior Backend Engineer / Founder"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Portfolio / Website
                </label>
                <input
                  type="text"
                  {...register('portfolio')}
                  placeholder="https://yoursite.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  LinkedIn URL
                </label>
                <input
                  type="text"
                  {...register('linkedin')}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  GitHub URL
                </label>
                <input
                  type="text"
                  {...register('github')}
                  placeholder="https://github.com/..."
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Global AI Writing Guidelines (Optional)
              </label>
              <textarea
                rows={3}
                {...register('customPrompt')}
                placeholder="Keep tone direct and conversational under 140 words..."
                className="w-full p-3 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
            </div>
          </Glass>

          {/* Blocklist / Never Email */}
          <Glass variant="surface" radius="outer" className="lg:col-span-5 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <h3 className="text-base font-display font-bold text-white">Exclusion Blocklist</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/25 text-[10px] font-mono font-bold text-rose-300">
                {blockList.length} blocked
              </span>
            </div>

            <p className="text-xs text-zinc-400">
              Add email addresses or domains (e.g. <code className="text-zinc-300">competitor.com</code>) to exclude from all future campaigns.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={newBlockEntry}
                onChange={(e) => setNewBlockEntry(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddBlockEntry();
                  }
                }}
                placeholder="domain.com or person@company.com"
                className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
              <button
                type="button"
                onClick={handleAddBlockEntry}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pt-1">
              {blockList.length > 0 ? (
                blockList.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-950 border border-white/10 text-[11px] font-mono text-zinc-300"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveBlockEntry(tag)}
                      className="text-zinc-500 hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))
              ) : (
                <div className="w-full py-6 text-center text-xs text-zinc-500 border border-dashed border-white/10 rounded-2xl">
                  No excluded domains or emails added yet.
                </div>
              )}
            </div>

            <textarea {...register('excludedEmails')} className="hidden" />
          </Glass>
        </div>
      </form>

      {/* Google OAuth Help Modal */}
      <GoogleVerificationModal
        isOpen={showGoogleModal}
        onClose={() => setShowGoogleModal(false)}
        onProceed={executeGoogleRedirect}
        isLoading={isRedirecting}
      />

      {/* Test Email Modal */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <Glass variant="strong" radius="outer" className="max-w-lg w-full p-6 space-y-4 border border-white/15">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-display font-bold text-white">Send Test Email</h3>
                <p className="text-xs text-zinc-400">
                  Verify live Gmail delivery &amp; PDF resume attachment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTestModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendTestEmail} className="space-y-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Send To
                  </label>
                  {gmailStatus?.email && (
                    <button
                      type="button"
                      onClick={() => setTestTo(gmailStatus.email || '')}
                      className="text-[10px] font-semibold text-violet-300 hover:underline cursor-pointer"
                    >
                      Use my email ({gmailStatus.email})
                    </button>
                  )}
                </div>
                <input
                  type="email"
                  required
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder="test@yourdomain.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Subject
                </label>
                <input
                  type="text"
                  value={testSubject}
                  onChange={(e) => setTestSubject(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Body
                </label>
                <textarea
                  rows={4}
                  value={testBody}
                  onChange={(e) => setTestBody(e.target.value)}
                  className="w-full p-3 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Attach Resume (Optional)
                </label>
                <select
                  value={testResumeId || ''}
                  onChange={(e) =>
                    setTestResumeId(e.target.value ? Number(e.target.value) : null)
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="">No Resume Attachment</option>
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {r.description ? `— ${r.description}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {testMessage && (
                <div
                  className={`p-3 rounded-xl border text-xs ${
                    testMessage.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                  }`}
                >
                  {testMessage.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTestModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isSendingTest}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSendingTest ? 'Sending...' : 'Send Test'}</span>
                </button>
              </div>
            </form>
          </Glass>
        </div>
      )}
    </div>
  );
};
