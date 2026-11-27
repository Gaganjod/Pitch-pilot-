import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Crown,
  Mail,
  Rocket,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PricingPage } from './PricingPage';
import { Glass } from '../components/glass/Glass';
import { APP_CONFIG } from '../config/app';

interface SubscriptionProps {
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

export const Subscription: React.FC<SubscriptionProps> = ({ user, onPaymentSuccess }) => {
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="flex items-center justify-center h-[50vh] text-zinc-400 text-sm font-medium">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 rounded-full border-2 border-zinc-800 border-t-violet-500 animate-spin" />
          <span>Loading subscription details...</span>
        </div>
      </div>
    );
  }

  const isPaid = user.paid || user.role === 'admin' || user.role === 'super_admin';

  if (!isPaid) {
    return <PricingPage user={user} onPaymentSuccess={onPaymentSuccess} />;
  }

  const planName =
    user.plan === 'monthly'
      ? 'Monthly Starter'
      : user.plan === 'six_months'
      ? '6-Month Growth Plan'
      : user.plan === 'yearly'
      ? 'Annual Pro Plan'
      : user.plan === 'lifetime'
      ? 'Lifetime Pro Access'
      : user.role === 'admin' || user.role === 'super_admin'
      ? 'Administrator Access'
      : `${APP_CONFIG.appName} Pro`;

  const formattedPaidUntil = user.paidUntil
    ? new Date(user.paidUntil).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : user.role === 'admin' || user.role === 'super_admin' || user.plan === 'lifetime'
    ? 'Never Expires'
    : 'Active Billing Cycle';

  return (
    <div className="space-y-6 animate-fade-in max-w-5xl">
      <Glass variant="strong" radius="outer" className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-violet-600/30">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-display font-bold text-white">{planName}</h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  <CheckCircle2 className="w-3 h-3" />
                  Active
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Full access to {APP_CONFIG.appName} campaigns, AI drafting, and extension sync.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/campaigns')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer"
          >
            <Rocket className="w-4 h-4" />
            <span>Open Campaigns</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-zinc-950/65 border border-white/[0.07] space-y-1.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <Mail className="w-3.5 h-3.5 text-violet-400" />
              Account Email
            </div>
            <div className="text-xs font-mono text-zinc-100 truncate">
              {user.email || 'Authorized User'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950/65 border border-white/[0.07] space-y-1.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              Valid Through
            </div>
            <div className="text-xs font-semibold text-zinc-100">{formattedPaidUntil}</div>
          </div>

          <div className="p-4 rounded-2xl bg-zinc-950/65 border border-white/[0.07] space-y-1.5">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
              Workspace Role
            </div>
            <div className="text-xs font-mono uppercase text-violet-300">{user.role}</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-violet-200">
            <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
            <span>Need billing assistance or invoice copies? Reach out anytime at {APP_CONFIG.supportEmail}.</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/support')}
            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-100 cursor-pointer shrink-0"
          >
            Contact Support
          </button>
        </div>
      </Glass>
    </div>
  );
};
