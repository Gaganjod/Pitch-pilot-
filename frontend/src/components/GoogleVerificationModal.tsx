import React from 'react';
import { ShieldCheck, ExternalLink, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Glass } from './glass/Glass';
import { APP_CONFIG } from '../config/app';

interface GoogleVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProceed: () => void;
  isLoading?: boolean;
}

export const GoogleVerificationModal: React.FC<GoogleVerificationModalProps> = ({
  isOpen,
  onClose,
  onProceed,
  isLoading = false,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-fade-in">
      <Glass
        variant="strong"
        radius="outer"
        className="max-w-lg w-full p-6 sm:p-7 space-y-5 relative border border-white/15 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-display font-bold text-zinc-100">
              Google Authorization Guide
            </h3>
            <p className="text-xs text-zinc-400">
              One-time step if Google shows an &ldquo;unverified app&rdquo; notice
            </p>
          </div>
        </div>

        {/* Privacy reassurance */}
        <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-zinc-300 leading-relaxed flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong className="text-emerald-300 font-semibold">100% Safe &amp; Send-Only:</strong>{' '}
            {APP_CONFIG.appName} only sends emails that you explicitly review and approve. We never read your inbox or delete messages.
          </span>
        </div>

        {/* Steps */}
        <div className="space-y-3 text-xs text-zinc-300">
          <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-white/8 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-zinc-100">
              <span className="w-5 h-5 rounded-full bg-violet-500/20 text-violet-300 flex items-center justify-center text-[10px] font-mono">
                1
              </span>
              Click &ldquo;Advanced&rdquo; at the bottom-left
            </div>
            <p className="text-zinc-400 pl-7">
              On Google&apos;s warning popup, choose the small <strong className="text-zinc-200 underline">Advanced</strong> link beneath the main card.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-white/8 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-zinc-100">
              <span className="w-5 h-5 rounded-full bg-violet-500/20 text-violet-300 flex items-center justify-center text-[10px] font-mono">
                2
              </span>
              Select &ldquo;Go to {APP_CONFIG.appName}&rdquo;
            </div>
            <p className="text-zinc-400 pl-7">
              Click the link at the bottom that says{' '}
              <span className="text-violet-300 font-mono">Go to {APP_CONFIG.appName} (unsafe)</span> — this simply reflects pending Google OAuth verification.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-zinc-950/60 border border-white/8 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-zinc-100">
              <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px] font-mono">
                3
              </span>
              Grant Send Permission &amp; Continue
            </div>
            <p className="text-zinc-400 pl-7">
              Confirm <strong className="text-zinc-200">Send email on your behalf</strong> and click <strong className="text-zinc-200">Continue</strong>. You can revoke access anytime from Google Account Security.
            </p>
          </div>
        </div>

        {/* Tip */}
        <div className="flex items-center gap-2 text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>Using your own Google Cloud OAuth credentials in Testing mode skips review delays if your email is added under Test Users.</span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-300 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onProceed}
            disabled={isLoading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-50"
          >
            <span>{isLoading ? 'Redirecting...' : 'Continue to Google'}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </Glass>
    </div>
  );
};
