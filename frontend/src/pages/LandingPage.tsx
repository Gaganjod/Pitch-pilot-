import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  FileText,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Puzzle,
  Rocket,
  Send,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { BrandLogo } from '../components/BrandLogo';

interface LandingPageProps {
  onAuthenticated: () => void;
  initialPaymentRequiredUserId: string | null;
  onClearPaymentRequired: () => void;
  clerkEnabled?: boolean;
  onOpenSignIn?: () => void;
  onOpenSignUp?: () => void;
}

const FAQS = [
  {
    question: `How does ${APP_CONFIG.appName} send emails without triggering spam filters?`,
    answer:
      'Every campaign is dispatched sequentially through your own Google Gmail API connection with randomized human-like delays, automatic daily warmup caps, and domain deduplication so your sender reputation stays protected.',
  },
  {
    question: 'Does the app read my personal Gmail inbox or messages?',
    answer:
      'No. We request only the narrow https://www.googleapis.com/auth/gmail.send permission. The system cannot read, list, modify, or delete any emails in your inbox.',
  },
  {
    question: 'Can I review and edit AI drafts before they are sent?',
    answer:
      'Yes. Generated emails stay in your Review Outbox where you can inspect, rewrite, regenerate with AI, or remove any recipient before starting the dispatch queue.',
  },
  {
    question: 'How does the Chrome Extension work?',
    answer:
      'Visit any company directory, careers page, or portfolio site, launch the PitchPilot Extractor from Chrome, and sync verified contacts straight into a target campaign in one click.',
  },
  {
    question: 'Can I cancel my subscription or disconnect Gmail anytime?',
    answer:
      'Anytime. You can revoke Google OAuth credentials inside Settings & Safety with a single click and manage or stop campaigns instantaneously.',
  },
];

const ROLE_PACKS = [
  {
    title: 'Tech Recruiters',
    subtitle: 'Engineering & Product Hiring Leads',
    count: '2,400+ verified leads',
    badge: 'Hiring',
  },
  {
    title: 'Founders & CEOs',
    subtitle: 'Seed to Series B Software Startups',
    count: '1,800+ decision makers',
    badge: 'B2B Sales',
  },
  {
    title: 'Agency Partners',
    subtitle: 'Design, Growth & Dev Boutiques',
    count: '1,100+ studio contacts',
    badge: 'Partnerships',
  },
  {
    title: 'VC & Angels',
    subtitle: 'Early-Stage Investment Partners',
    count: '650+ active funds',
    badge: 'Fundraising',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onAuthenticated,
  initialPaymentRequiredUserId,
  onClearPaymentRequired,
  clerkEnabled = true,
  onOpenSignIn,
  onOpenSignUp,
}) => {
  const navigate = useNavigate();

  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showMockPaymentModal, setShowMockPaymentModal] = useState(false);
  const [mockOrderId, setMockOrderId] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'six_months' | 'yearly' | 'lifetime' | null>(null);

  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const [showWaitlistModal, setShowWaitlistModal] = useState(false);
  const [selectedRolePack, setSelectedRolePack] = useState('Founders & CEOs');
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);
  const [isSubmittingWaitlist, setIsSubmittingWaitlist] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');

  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  useEffect(() => {
    document.title = `${APP_CONFIG.appName} – AI Cold Outreach & Career Email Automation`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        `${APP_CONFIG.appName} helps founders, outreach teams, and job seekers automate personalized Gmail outreach using secure Google OAuth, Grok AI drafting, lead lists, and campaign tracking.`
      );
    }
  }, []);

  const handleSignIn = () => {
    if (clerkEnabled && onOpenSignIn) {
      onOpenSignIn();
      return;
    }
    setErrorMsg(
      'Sign In requires VITE_CLERK_PUBLISHABLE_KEY in frontend/.env. Use "UI Showcase" to browse all PitchPilot workspace screens in preview mode.'
    );
  };

  const handleSignUp = () => {
    if (clerkEnabled && onOpenSignUp) {
      onOpenSignUp();
      return;
    }
    setErrorMsg(
      'Creating a workspace requires VITE_CLERK_PUBLISHABLE_KEY in frontend/.env. Use "UI Showcase" to browse all PitchPilot workspace screens in preview mode.'
    );
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/auth/google/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passcode }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Incorrect passcode');

      localStorage.setItem('token', data.token);
      onAuthenticated();
    } catch (err: any) {
      setErrorMsg(err.message || 'Incorrect passcode');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartPurchase = async (plan: 'monthly' | 'six_months' | 'yearly' | 'lifetime') => {
    setErrorMsg(null);
    setIsSubmitting(true);
    setSelectedPlan(plan);

    try {
      const res = await fetch('/api/auth/google/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const order = await res.json();

      if (!res.ok) throw new Error(order.error || 'Failed to create payment order');
      if (!order.id) throw new Error('Payment order is missing an order ID. Please try again.');

      if (order.mock) {
        setMockOrderId(order.id);
        setShowMockPaymentModal(true);
        setIsSubmitting(false);
        return;
      }

      if (!(window as any).Razorpay) {
        throw new Error('Payment gateway failed to load. Please refresh and try again.');
      }

      const planLabelMap: Record<string, string> = {
        monthly: 'Monthly Starter Subscription',
        six_months: '6-Month Growth Subscription',
        yearly: 'Annual Pro Subscription',
        lifetime: 'Lifetime Access License',
      };

      const options = {
        key: order.key_id || 'rzp_test_yourkeyid',
        amount: order.amount,
        currency: order.currency,
        name: APP_CONFIG.appName,
        description: planLabelMap[plan] || 'Subscription License',
        order_id: order.id,
        handler: async function (response: any) {
          try {
            const verifyRes = await fetch('/api/auth/google/razorpay/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                plan,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              localStorage.setItem('token', verifyData.token);
              onAuthenticated();
            } else {
              setErrorMsg('Payment verification failed.');
            }
          } catch {
            setErrorMsg('Failed to verify payment with server.');
          }
        },
        prefill: {
          name: 'Workspace Member',
          email: 'member@example.com',
        },
        theme: {
          color: '#7c3aed',
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (err: any) {
      setErrorMsg(err.message || 'Payment server connection failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyMockPayment = async () => {
    if (!mockOrderId || !selectedPlan) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/auth/google/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: mockOrderId,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          plan: selectedPlan,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error((errData as any).error || `Verification failed (${res.status})`);
      }
      const data = await res.json();
      if (data.success) {
        localStorage.setItem('token', data.token);
        onAuthenticated();
      } else {
        setErrorMsg('Simulated verification failed.');
      }
    } catch {
      setErrorMsg('Failed to process simulated license.');
    } finally {
      setIsSubmitting(false);
      setShowMockPaymentModal(false);
    }
  };

  const handleOpenWaitlist = (rolePackName: string) => {
    setSelectedRolePack(rolePackName);
    setWaitlistSubmitted(false);
    setWaitlistError('');
    setShowWaitlistModal(true);
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistEmail.trim() || !waitlistEmail.includes('@')) {
      setWaitlistError('Please enter a valid email address.');
      return;
    }

    setIsSubmittingWaitlist(true);
    setWaitlistError('');

    try {
      const res = await fetch('/api/waitlist/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: waitlistEmail,
          rolePack: selectedRolePack,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit request');

      setWaitlistSubmitted(true);
    } catch (err: any) {
      setWaitlistError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsSubmittingWaitlist(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07070B] text-zinc-100 font-sans selection:bg-violet-500/30 selection:text-violet-100 relative overflow-x-hidden">
      {/* Ambient Obsidian & Electric Violet Backdrop */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div
          className="absolute inset-0 bg-obsidian-grid opacity-55"
          style={{
            maskImage: 'radial-gradient(ellipse 80% 60% at 50% 15%, black 35%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 15%, black 35%, transparent 100%)',
          }}
        />
        <div
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[560px] rounded-full blur-[150px]"
          style={{
            background:
              'radial-gradient(circle, rgba(124, 58, 237, 0.24) 0%, rgba(79, 70, 229, 0.12) 45%, transparent 75%)',
          }}
        />
        <div
          className="absolute top-[50%] -right-40 w-[520px] h-[520px] rounded-full blur-[150px]"
          style={{
            background: 'radial-gradient(circle, rgba(16, 185, 129, 0.08) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* Top Glass Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#07070B]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#" className="focus:outline-none">
            <BrandLogo size="sm" subtitle="Cold Outreach OS" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-zinc-400">
            <a href="#workflow" className="hover:text-zinc-100 transition-colors">
              Workflow
            </a>
            <a href="#features" className="hover:text-zinc-100 transition-colors">
              Capabilities
            </a>
            <a href="#extension" className="hover:text-zinc-100 transition-colors">
              Extension
            </a>
            <a href="#pricing" className="hover:text-zinc-100 transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-zinc-100 transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {import.meta.env.DEV && !clerkEnabled && (
              <Link
                to="/ui-preview"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-500/35 bg-violet-500/15 hover:bg-violet-500/25 text-[11px] font-bold text-violet-200 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                <span>UI Showcase</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => navigate('/admin-portal')}
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-xl text-[11px] font-semibold text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] transition-colors cursor-pointer"
              aria-label="Admin Portal"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={handleSignIn}
              className="px-3.5 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={handleSignUp}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/30 transition-all cursor-pointer active:scale-[0.98]"
            >
              <span>Start Free</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Payment Required / Error Alert Bar if triggered */}
      {(initialPaymentRequiredUserId || errorMsg) && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
          <div className="glass-surface rounded-2xl px-4 py-3 border-amber-500/30 bg-amber-500/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-amber-200">
              <Zap className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {errorMsg ||
                  `Subscription upgrade required for workspace session (${initialPaymentRequiredUserId}). Choose any plan below to unlock unlimited campaigns.`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="#pricing"
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 font-bold text-[11px] hover:bg-amber-400 transition-colors"
              >
                View Plans
              </a>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  onClearPaymentRequired();
                }}
                className="p-1 text-amber-300/70 hover:text-amber-100 cursor-pointer"
                aria-label="Dismiss alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Copy + Action Card */}
          <div className="lg:col-span-6 space-y-7">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/10 border border-violet-500/30 text-[11px] font-semibold text-violet-300">
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              <span>{APP_CONFIG.appName} 2.0 · Personal AI Outreach Workspace</span>
            </div>

            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-display font-extrabold tracking-tight leading-[1.06] text-white">
                Cold outreach that sounds{' '}
                <span className="bg-gradient-to-r from-violet-400 via-fuchsia-300 to-emerald-300 bg-clip-text text-transparent">
                  handcrafted
                </span>{' '}
                and delivers like clockwork.
              </h1>
              <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
                Capture leads with the Chrome Extractor, tailor pitches to every recipient using your resume and Grok AI, review drafts in one queue, and dispatch directly from your Gmail with smart anti-spam pacing.
              </p>
            </div>

            {/* Auth / Access Glass Box */}
            <div className="glass-surface-strong rounded-3xl p-5 sm:p-6 max-w-lg space-y-4">
              {showAdminLogin ? (
                <form onSubmit={handleAdminLogin} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-100">Workspace Passcode Login</h3>
                      <p className="text-xs text-zinc-400">Enter your configured admin passcode.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAdminLogin(false)}
                      className="text-xs text-zinc-400 hover:text-zinc-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Enter admin passcode..."
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? 'Verifying...' : 'Unlock'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-100">
                        Launch {APP_CONFIG.appName} Workspace
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Includes a 7-day full workspace trial · Connect Gmail in 30 seconds
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Ready
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={handleSignUp}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-bold text-white shadow-xl shadow-violet-600/30 transition-all cursor-pointer active:scale-[0.99]"
                    >
                      <Rocket className="w-4 h-4" />
                      <span>Create Workspace</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSignIn}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/12 text-sm font-semibold text-zinc-100 transition-all cursor-pointer"
                    >
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-zinc-500">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      Send-only Gmail OAuth
                    </span>
                    <div className="flex items-center gap-3">
                      {import.meta.env.DEV && !clerkEnabled && (
                        <Link
                          to="/ui-preview"
                          className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 font-semibold transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          Explore UI Showcase
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAdminLogin(true)}
                        className="inline-flex items-center gap-1 text-zinc-500 hover:text-violet-300 transition-colors cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        Passcode login
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Trust indicators */}
            <div className="grid grid-cols-3 gap-4 max-w-lg pt-2">
              <div className="space-y-0.5">
                <div className="text-lg font-mono font-extrabold text-white">Send-Only</div>
                <div className="text-[11px] text-zinc-500">Zero inbox read scope</div>
              </div>
              <div className="space-y-0.5">
                <div className="text-lg font-mono font-extrabold text-violet-300">AES-256</div>
                <div className="text-[11px] text-zinc-500">Encrypted token storage</div>
              </div>
              <div className="space-y-0.5">
                <div className="text-lg font-mono font-extrabold text-emerald-300">1-Click</div>
                <div className="text-[11px] text-zinc-500">Chrome email capture</div>
              </div>
            </div>
          </div>

          {/* Right Live Dashboard Preview */}
          <div className="lg:col-span-6 relative">
            <div className="absolute -inset-6 bg-gradient-to-tr from-violet-600/20 via-indigo-500/10 to-emerald-500/10 blur-3xl rounded-full pointer-events-none" />
            <div className="relative glass-surface-strong rounded-3xl p-4 sm:p-5 border border-white/15 shadow-2xl space-y-4">
              {/* Mock Browser Window Chrome */}
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/70" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
                </div>
                <div className="px-3 py-1 rounded-full bg-zinc-950/80 border border-white/[0.08] text-[10px] font-mono text-zinc-400">
                  app.{APP_CONFIG.appName.toLowerCase().replace(/\s+/g, '')}.workspace
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Gmail Connected
                </div>
              </div>

              {/* Mini KPI Bento */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-zinc-950/70 border border-white/[0.07]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Daily Warmup
                  </div>
                  <div className="text-xl font-mono font-extrabold text-white mt-1">
                    38 <span className="text-xs text-zinc-500">/ 50</span>
                  </div>
                  <div className="mt-2 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-violet-500 to-emerald-400" />
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-950/70 border border-white/[0.07]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Outbox Ready
                  </div>
                  <div className="text-xl font-mono font-extrabold text-violet-300 mt-1">14</div>
                  <div className="text-[10px] text-zinc-500 mt-1">AI-tailored drafts</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-zinc-950/70 border border-white/[0.07]">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Delivery Rate
                  </div>
                  <div className="text-xl font-mono font-extrabold text-emerald-300 mt-1">99.2%</div>
                  <div className="text-[10px] text-zinc-500 mt-1">Staggered cadence</div>
                </div>
              </div>

              {/* Live Draft Card */}
              <div className="p-4 rounded-2xl bg-zinc-950/75 border border-violet-500/25 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-violet-300">
                      <Cpu className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-zinc-100">
                        Maya Lin · VP Engineering @ NovaStack
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500">
                        Subject: Scaling distributed ingestion at NovaStack
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-semibold text-violet-300">
                    Ready to Send
                  </span>
                </div>

                <p className="text-[11px] text-zinc-400 leading-relaxed bg-black/30 rounded-xl p-3 border border-white/[0.05]">
                  Hi Maya — noticed NovaStack just rolled out real-time stream workers. I recently cut p99 pipeline latency by 42% using TypeScript &amp; Postgres queues and attached my brief resume for a quick look...
                </p>

                <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1">
                  <span className="flex items-center gap-1.5">
                    <FileText className="w-3 h-3 text-violet-400" />
                    Resume_2026.pdf attached · Unsubscribe footer active
                  </span>
                  <span className="text-emerald-400 font-semibold">Next send in 42s</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Manual vs PitchPilot Comparison */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">
            Why Switch
          </span>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">
            Stop choosing between speed and personal craft
          </h2>
          <p className="text-sm text-zinc-400">
            Writing pitches one by one burns hours, while generic mail-merges ruin your domain reputation. {APP_CONFIG.appName} gives you bespoke outreach with automated guardrails.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-surface rounded-3xl p-6 sm:p-8 border border-white/8 space-y-5 opacity-85">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                The Old Way
              </span>
              <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-[10px] font-semibold text-rose-300">
                Error-Prone &amp; Slow
              </span>
            </div>
            <h3 className="text-xl font-display font-bold text-zinc-200">
              Manual Spreadsheets &amp; Copy-Paste
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                Copy-pasting the wrong company or recruiter name under fatigue.
              </li>
              <li className="flex items-start gap-2.5">
                <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                Sending bursts at once that trigger Gmail spam throttling.
              </li>
              <li className="flex items-start gap-2.5">
                <X className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                Zero tracking for excluded domains, opt-outs, or prior outreach history.
              </li>
            </ul>
          </div>

          <div className="glass-surface-strong rounded-3xl p-6 sm:p-8 border border-violet-500/35 space-y-5 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-violet-300">
                With {APP_CONFIG.appName}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
                Automated &amp; Human-Safe
              </span>
            </div>
            <h3 className="text-xl font-display font-bold text-white">
              Intelligent, Throttled Direct-Gmail Pipeline
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                Grok AI pairs your PDF resume with each company and role before you review.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                Built-in warmup curve, randomized delays, and automatic daily safety caps.
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                Per-user dedupe, blocklist domains, and 1-click unsubscribe compliance.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Capabilities Bento */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">
              Platform Capabilities
            </span>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mt-2">
              Everything required to run serious outreach
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md">
            Built cleanly from database schema to Chrome extension without third-party SMTP relays or bloated CRM overhead.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: Bot,
              title: 'Grok AI Draft Engine',
              desc: 'Parses your uploaded PDF resume and writes concise, non-generic messages tailored to each recipient’s company and role, plus instant custom template fallback.',
            },
            {
              icon: Shield,
              title: 'Send-Only Gmail OAuth',
              desc: 'Uses official Google OAuth with encrypted refresh tokens and restricted send-only scopes. Disconnect anytime in one click.',
            },
            {
              icon: Clock,
              title: 'Warmup & Smart Throttling',
              desc: 'Gradually scales daily volume with randomized intervals between dispatches so your inbox sender score stays healthy.',
            },
            {
              icon: Upload,
              title: 'Flexible Contact Importer',
              desc: 'Import via CSV spreadsheets, raw pasted email lists, manual entry, or import shared campaign packs directly inside any campaign.',
            },
            {
              icon: Terminal,
              title: 'Live Delivery Telemetry',
              desc: 'Inspect queued, ready, skipped, sent, and failed contacts in real time alongside full campaign history and system execution logs.',
            },
            {
              icon: Lock,
              title: 'Blocklist & Unsubscribe Guard',
              desc: 'Exclude personal domains or previously pitched companies automatically and honor recipient opt-outs with built-in unsubscribe links.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="glass-surface glass-surface-interactive rounded-3xl p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-display font-bold text-zinc-100">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Step Workflow */}
      <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="glass-surface rounded-3xl p-6 sm:p-10 space-y-8">
          <div className="max-w-2xl space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
              From zero contacts to inbox replies in four focused steps
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01',
                icon: Mail,
                title: 'Connect Gmail & Resume',
                desc: 'Authorize send-only Gmail access and upload your PDF resume once.',
              },
              {
                step: '02',
                icon: Users,
                title: 'Capture or Import Leads',
                desc: 'Upload CSVs, paste emails, or capture directly from websites with the Chrome Extension.',
              },
              {
                step: '03',
                icon: Sparkles,
                title: 'Generate & Review',
                desc: 'Preview every AI or template email in your Outbox before giving the green light.',
              },
              {
                step: '04',
                icon: Send,
                title: 'Staggered Launch',
                desc: 'Queue your campaign and let the background engine send safely at natural intervals.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="p-5 rounded-2xl bg-zinc-950/65 border border-white/[0.08] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-violet-400">{item.step}</span>
                    <Icon className="w-4 h-4 text-zinc-400" />
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100">{item.title}</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Chrome Extension Showcase */}
      <section id="extension" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="glass-surface-strong rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[11px] font-bold text-violet-300">
              <Puzzle className="w-3.5 h-3.5" />
              <span>Companion Chrome Extension</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
              Extract leads from any page straight into {APP_CONFIG.appName}
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Combine the <strong className="text-zinc-200">Chrome Extractor</strong> with{' '}
              <strong className="text-zinc-200">{APP_CONFIG.appName}</strong> to scan team pages, job boards, and founder directories automatically with pagination and deduplication built in.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-300">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                1-click web auth handshake
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                Multi-page crawl &amp; scroll support
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                Live campaign picker inside popup
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                Automatic noise &amp; asset filtering
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              {APP_CONFIG.extensionStoreUrl ? (
                <a
                  href={APP_CONFIG.extensionStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all"
                >
                  <Globe className="w-4 h-4" />
                  Install Chrome Extension
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleSignUp}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer"
                >
                  <Puzzle className="w-4 h-4" />
                  Connect Extension After Signup
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-zinc-950 border border-white/12 p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <BrandLogo size="xs" />
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-semibold">
                  Synced
                </span>
              </div>
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Detected Contacts (4)
                </div>
                {['talent@acmelabs.io', 'founders@orbital.dev', 'hiring@verge.ai', 'people@northstar.co'].map(
                  (addr) => (
                    <div
                      key={addr}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-900/90 border border-white/[0.06] text-xs font-mono text-zinc-200"
                    >
                      <span>{addr}</span>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                  )
                )}
              </div>
              <div className="pt-1 flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">Target: Q2 Product Roles</span>
                <span className="px-3 py-1 rounded-lg bg-violet-600 text-white font-semibold">
                  Sync Selected
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Role-Based Lead Packs Waitlist */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">
              Optional Add-On Packs
            </span>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1.5">
              Verified Role-Based Contact Packs
            </h2>
          </div>
          <p className="text-xs text-zinc-400 max-w-md">
            Contact packs integrate directly into your {APP_CONFIG.appName} campaign dashboard. Request early access to curated role drops.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ROLE_PACKS.map((pack) => (
            <div
              key={pack.title}
              className="glass-surface rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-violet-500/35 transition-all"
            >
              <div className="space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/25 text-[10px] font-bold text-violet-300">
                  {pack.badge}
                </span>
                <h3 className="text-base font-display font-bold text-zinc-100">{pack.title}</h3>
                <p className="text-xs text-zinc-400">{pack.subtitle}</p>
                <div className="text-[11px] font-mono text-emerald-300 pt-1">{pack.count}</div>
              </div>
              <button
                type="button"
                onClick={() => handleOpenWaitlist(pack.title)}
                className="w-full py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-violet-600 border border-white/10 hover:border-violet-500 text-xs font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer"
              >
                Request Access
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto space-y-3 mb-12">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">
            Simple Licensing
          </span>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">
            Predictable pricing tailored for your runway
          </h2>
          <p className="text-sm text-zinc-400">
            Start with a 7-day free workspace trial or unlock full Pro access right away with zero hidden per-seat fees.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Monthly */}
          <div className="glass-surface rounded-3xl p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-zinc-200">Monthly Starter</span>
                <span className="text-[10px] font-mono uppercase text-zinc-500">Flexible</span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-display font-extrabold text-white">₹299</span>
                <span className="text-xs text-zinc-400">/ month</span>
              </div>
              <p className="text-xs text-zinc-400">
                Full campaign automation, Grok AI drafting, and extension sync billed monthly.
              </p>
              <ul className="space-y-2.5 text-xs text-zinc-300 pt-2">
                {['Unlimited campaigns & drafts', 'Direct send-only Gmail OAuth', 'Smart warmup & stagger queues', 'Chrome Extension auto-sync'].map(
                  (f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-violet-400 shrink-0" />
                      {f}
                    </li>
                  )
                )}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleStartPurchase('monthly')}
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-zinc-100 transition-all cursor-pointer disabled:opacity-50"
            >
              Choose Monthly
            </button>
          </div>

          {/* 6-Month Growth (Featured) */}
          <div className="glass-surface-strong rounded-3xl p-7 flex flex-col justify-between space-y-6 border-2 border-violet-500/60 shadow-[0_24px_70px_-16px_rgba(124,58,237,0.45)] relative">
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-[10px] font-bold uppercase tracking-wider text-white shadow-lg">
              Most Popular
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">6-Month Growth</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 text-[10px] font-bold">
                  Save 11%
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-display font-extrabold text-white">₹1,599</span>
                <span className="text-xs text-zinc-400">/ 6 months</span>
              </div>
              <p className="text-xs text-zinc-300">
                Built for active job hunts, outbound sales sprints, and agency pipeline generation.
              </p>
              <ul className="space-y-2.5 text-xs text-zinc-200 pt-2">
                {[
                  'Everything in Monthly Starter',
                  'Multiple resume & pitch profiles',
                  'Custom domain & email exclusion lists',
                  'Priority support & shareable campaign links',
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleStartPurchase('six_months')}
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-bold text-white shadow-xl shadow-violet-600/30 transition-all cursor-pointer disabled:opacity-50"
            >
              Get 6-Month Access
            </button>
          </div>

          {/* Yearly */}
          <div className="glass-surface rounded-3xl p-7 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-zinc-200">Annual Pro</span>
                <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 text-[10px] font-bold">
                  Best Value
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-4xl font-display font-extrabold text-white">₹2,999</span>
                <span className="text-xs text-zinc-400">/ year</span>
              </div>
              <p className="text-xs text-zinc-400">
                Year-round outreach automation at just ₹250/month with uninterrupted delivery logs.
              </p>
              <ul className="space-y-2.5 text-xs text-zinc-300 pt-2">
                {['Everything in 6-Month Growth', 'Full-year outreach history & audit logs', 'Early access to verified Role Packs', 'Instant license activation'].map(
                  (f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-violet-400 shrink-0" />
                      {f}
                    </li>
                  )
                )}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => handleStartPurchase('yearly')}
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-zinc-100 transition-all cursor-pointer disabled:opacity-50"
            >
              Choose Annual Pro
            </button>
          </div>
        </div>
      </section>

      {/* Google OAuth & Security Disclosures */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="glass-surface rounded-3xl p-6 sm:p-9 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-5">
            <div>
              <h2 className="text-2xl font-display font-bold text-white">
                Security, Privacy &amp; Google Limited Use
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                {APP_CONFIG.appName} is engineered around strict least-privilege permissions and full user ownership.
              </p>
            </div>
            <TrendingUp className="w-6 h-6 text-violet-400 shrink-0" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-zinc-400 leading-relaxed">
            <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/[0.06] space-y-2">
              <div className="font-bold text-zinc-200 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Send-Only Gmail Scope
              </div>
              <p>
                {APP_CONFIG.appName} requests Gmail authorization solely to create, review, and dispatch emails you approve. We never ask for your password and never read your inbox.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/[0.06] space-y-2">
              <div className="font-bold text-zinc-200 flex items-center gap-2">
                <Lock className="w-4 h-4 text-violet-400" />
                Encrypted Credentials
              </div>
              <p>
                OAuth refresh tokens are encrypted at rest with AES-256-CBC using your server encryption key and can be revoked immediately in Settings.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-950/60 border border-white/[0.06] space-y-2">
              <div className="font-bold text-zinc-200 flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-400" />
                Support &amp; Compliance
              </div>
              <p>
                Every campaign automatically appends a clean unsubscribe footer. Need help with {APP_CONFIG.appName}? Reach out at{' '}
                <a
                  href={`mailto:${APP_CONFIG.supportEmail}`}
                  className="text-violet-300 hover:underline font-mono"
                >
                  {APP_CONFIG.supportEmail}
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center space-y-2 mb-8">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-400">
            Questions &amp; Answers
          </span>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <div
                key={item.question}
                className="glass-surface rounded-2xl overflow-hidden transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setActiveFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-semibold text-zinc-100">{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-violet-400' : ''
                      }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-zinc-400 leading-relaxed border-t border-white/[0.06] pt-3">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] bg-zinc-950/60 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <BrandLogo size="sm" />
            <p className="text-xs text-zinc-500">
              © 2026 {APP_CONFIG.appName}. All rights reserved.
              {APP_CONFIG.developerName && (
                <>
                  {' '}
                  · Built by{' '}
                  {APP_CONFIG.developerUrl ? (
                    <a
                      href={APP_CONFIG.developerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-300 hover:text-violet-300 transition-colors"
                    >
                      {APP_CONFIG.developerName}
                    </a>
                  ) : (
                    <span className="text-zinc-300">{APP_CONFIG.developerName}</span>
                  )}
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-400">
            <Link to="/support" className="hover:text-zinc-100 transition-colors">
              Support
            </Link>
            <Link to="/privacy" className="hover:text-zinc-100 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-zinc-100 transition-colors">
              Terms of Service
            </Link>
            <a
              href={`mailto:${APP_CONFIG.supportEmail}`}
              className="hover:text-violet-300 transition-colors font-mono"
            >
              {APP_CONFIG.supportEmail}
            </a>
          </div>
        </div>
      </footer>

      {/* Waitlist Modal */}
      {showWaitlistModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-surface-strong rounded-3xl max-w-md w-full p-6 space-y-4 relative border border-white/15">
            <button
              type="button"
              onClick={() => setShowWaitlistModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 pr-6">
              <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                Verified Contact Pack
              </span>
              <h3 className="text-lg font-display font-bold text-white">{selectedRolePack}</h3>
              <p className="text-xs text-zinc-400">
                Leave your email and we’ll notify you as soon as this verified contact drop is ready inside {APP_CONFIG.appName}.
              </p>
            </div>

            {waitlistSubmitted ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto" />
                <div className="text-sm font-bold text-emerald-200">You&apos;re on the priority list!</div>
                <p className="text-xs text-zinc-400">
                  Registered <span className="font-mono text-zinc-200">{waitlistEmail}</span> for{' '}
                  {selectedRolePack}.
                </p>
              </div>
            ) : (
              <form onSubmit={handleWaitlistSubmit} className="space-y-3">
                <input
                  type="email"
                  required
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                />
                {waitlistError && <p className="text-xs text-rose-400">{waitlistError}</p>}
                <button
                  type="submit"
                  disabled={isSubmittingWaitlist}
                  className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingWaitlist ? 'Submitting...' : 'Notify Me'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Simulated Razorpay Sandbox Modal */}
      {showMockPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-surface-strong rounded-3xl max-w-md w-full p-6 space-y-5 relative border border-white/15">
            <button
              type="button"
              onClick={() => setShowMockPaymentModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1 pr-6">
              <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400">
                Development Billing Mode
              </span>
              <h3 className="text-lg font-display font-bold text-white">Simulated Checkout</h3>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Live Razorpay API keys are not configured yet. Verify this simulated order to unlock access in development mode:
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-950/80 border border-white/[0.08] space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-zinc-500">Gateway:</span>
                <span className="text-violet-300 font-bold">Simulated Razorpay</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Plan:</span>
                <span className="text-zinc-200">{selectedPlan}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Order ID:</span>
                <span className="text-zinc-300 truncate max-w-[200px]">{mockOrderId}</span>
              </div>
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowMockPaymentModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleVerifyMockPayment}
                disabled={isSubmitting}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Activating...' : 'Complete Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
