import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, CreditCard, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';
import { Glass } from '../components/glass/Glass';
import { APP_CONFIG } from '../config/app';

interface PricingPageProps {
  user?: {
    id: number;
    email: string | null;
  } | null;
  onPaymentSuccess?: (token: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ user, onPaymentSuccess }) => {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'six_months' | 'yearly'>('six_months');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showMockPaymentModal, setShowMockPaymentModal] = useState(false);
  const [mockOrderId, setMockOrderId] = useState('');

  useEffect(() => {
    if ((window as any).Razorpay) return;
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

  const verifyPayment = async (
    orderId: string,
    paymentId: string,
    signature: string,
    plan: string
  ) => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/google/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
          plan,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Payment verification failed.');
      }
      if (data.token) {
        localStorage.setItem('token', data.token);
      }
      if (onPaymentSuccess) {
        onPaymentSuccess(data.token || '');
      } else {
        window.location.reload();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Verification failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartPurchase = async (plan: 'monthly' | 'six_months' | 'yearly') => {
    setSelectedPlan(plan);
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const response = await fetch('/api/auth/google/razorpay/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to initiate payment.');
      }

      if (data.mock) {
        setMockOrderId(data.id || `order_mock_${plan}_${Date.now()}`);
        setShowMockPaymentModal(true);
        setIsSubmitting(false);
        return;
      }

      if ((window as any).Razorpay) {
        const options = {
          key: data.key_id,
          amount: data.amount,
          currency: data.currency,
          name: APP_CONFIG.appName,
          description: `${plan.toUpperCase().replace('_', ' ')} Plan`,
          order_id: data.id,
          handler: async function (res: any) {
            await verifyPayment(
              res.razorpay_order_id,
              res.razorpay_payment_id,
              res.razorpay_signature,
              plan
            );
          },
          prefill: {
            email: user?.email || '',
          },
          theme: {
            color: '#7c3aed',
          },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      } else {
        throw new Error('Razorpay SDK failed to load. Please refresh and try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error processing subscription purchase.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyMockPayment = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/google/razorpay/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: mockOrderId,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          razorpay_signature: 'mock_signature_valid',
          plan: selectedPlan,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Mock verification failed.');
      }
      if (data.token) {
        localStorage.setItem('token', data.token);
      }
      if (onPaymentSuccess) {
        onPaymentSuccess(data.token || '');
      } else {
        window.location.reload();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Mock payment error.');
    } finally {
      setIsSubmitting(false);
      setShowMockPaymentModal(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Banner */}
      <Glass variant="surface" radius="outer" className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold uppercase tracking-wider text-violet-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Workspace Upgrade</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Choose a Plan to Unlock {APP_CONFIG.appName}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
            Remove trial restrictions and get unlimited AI email generation, direct Gmail queue dispatch, Chrome Extension auto-sync, and full audit history.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2 rounded-xl shrink-0">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Instant activation · Razorpay Secure</span>
        </div>
      </Glass>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} className="text-rose-200 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Monthly */}
        <Glass variant="surface" radius="outer" className="p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-zinc-100">Monthly Starter</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/[0.06] text-[10px] font-mono text-zinc-400">
                1 Month
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-display font-extrabold text-white">₹299</span>
              <span className="text-xs text-zinc-400">/ month</span>
            </div>
            <p className="text-xs text-zinc-400">
              Flexible month-to-month access with full AI drafting and campaign queuing.
            </p>
            <ul className="space-y-2.5 text-xs text-zinc-300 pt-2 border-t border-white/[0.06]">
              {[
                'Unlimited campaigns & AI drafts',
                'Direct Gmail send-only integration',
                'Smart anti-spam delays & warmup',
                'Chrome Extension contact sync',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-violet-400 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleStartPurchase('monthly')}
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-zinc-100 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSubmitting && selectedPlan === 'monthly' ? 'Processing...' : 'Select Monthly Plan'}
          </button>
        </Glass>

        {/* 6 Months */}
        <Glass
          variant="strong"
          radius="outer"
          className="p-6 sm:p-7 flex flex-col justify-between space-y-6 border-2 border-violet-500/60 shadow-[0_24px_60px_-16px_rgba(124,58,237,0.45)] relative"
        >
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-[10px] font-bold uppercase tracking-wider text-white">
            Recommended
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">6-Month Growth</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300">
                Save 11%
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-display font-extrabold text-white">₹1,599</span>
              <span className="text-xs text-zinc-400">/ 6 months</span>
            </div>
            <p className="text-xs text-zinc-300">
              Our most popular tier for serious outreach sprints and consistent pipeline building.
            </p>
            <ul className="space-y-2.5 text-xs text-zinc-200 pt-2 border-t border-white/[0.08]">
              {[
                'Everything in Monthly Starter',
                'Multiple tailored resume attachments',
                'Custom domain blocklist & dedupe',
                'Shareable campaign import links',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{feat}</span>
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
            {isSubmitting && selectedPlan === 'six_months' ? 'Processing...' : 'Upgrade to 6-Month Plan'}
          </button>
        </Glass>

        {/* Yearly */}
        <Glass variant="surface" radius="outer" className="p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-zinc-100">Annual Pro</span>
              <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/25 text-[10px] font-bold text-violet-300">
                Best Value
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-display font-extrabold text-white">₹2,999</span>
              <span className="text-xs text-zinc-400">/ year</span>
            </div>
            <p className="text-xs text-zinc-400">
              Full 12 months of continuous automation at ₹250/month effective pricing.
            </p>
            <ul className="space-y-2.5 text-xs text-zinc-300 pt-2 border-t border-white/[0.06]">
              {[
                'Everything in 6-Month Growth',
                'Full year sent archive & audit logs',
                'Priority feature updates',
                'Zero renewal interruptions',
              ].map((feat) => (
                <li key={feat} className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-violet-400 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleStartPurchase('yearly')}
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-xs font-bold text-zinc-100 transition-all cursor-pointer disabled:opacity-50"
          >
            {isSubmitting && selectedPlan === 'yearly' ? 'Processing...' : 'Select Annual Pro'}
          </button>
        </Glass>
      </div>

      {/* Simulated Dev Checkout Modal */}
      {showMockPaymentModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <Glass variant="strong" radius="outer" className="max-w-md w-full p-6 space-y-5 border border-white/15 relative">
            <button
              type="button"
              onClick={() => setShowMockPaymentModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 pr-6">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-display font-bold text-white">Simulated Checkout</h3>
                <p className="text-xs text-zinc-400">Dev mode active (Razorpay keys unset)</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-950/75 border border-white/[0.08] space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-zinc-500">Account:</span>
                <span className="text-zinc-200 truncate max-w-[200px]">{user?.email || 'Member'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Plan:</span>
                <span className="text-violet-300 font-bold uppercase">{selectedPlan}</span>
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
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Activating...' : 'Approve Sandbox Payment'}</span>
              </button>
            </div>
          </Glass>
        </div>
      )}
    </div>
  );
};
