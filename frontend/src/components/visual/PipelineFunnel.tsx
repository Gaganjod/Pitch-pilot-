import React from 'react';
import { Users, Sparkles, Clock, Send } from 'lucide-react';

interface FunnelStep {
  label: string;
  count: number;
  icon: React.FC<{ className?: string }>;
  accentText: string;
  barClass: string;
  ringClass: string;
  iconBg: string;
}

interface PipelineFunnelProps {
  contactsCount: number;
  draftsCount: number;
  reviewCount: number;
  sentCount: number;
}

export const PipelineFunnel: React.FC<PipelineFunnelProps> = ({
  contactsCount,
  draftsCount,
  reviewCount,
  sentCount,
}) => {
  const steps: FunnelStep[] = [
    {
      label: 'Contacts Added',
      count: contactsCount,
      icon: Users,
      accentText: 'text-violet-300',
      barClass: 'from-violet-500 to-indigo-500',
      ringClass: 'ring-violet-500/20 border-violet-500/30',
      iconBg: 'bg-violet-500/15',
    },
    {
      label: 'AI Drafts Ready',
      count: draftsCount,
      icon: Sparkles,
      accentText: 'text-indigo-300',
      barClass: 'from-indigo-500 to-sky-500',
      ringClass: 'ring-indigo-500/20 border-indigo-500/30',
      iconBg: 'bg-indigo-500/15',
    },
    {
      label: 'Pending Review',
      count: reviewCount,
      icon: Clock,
      accentText: 'text-amber-300',
      barClass: 'from-amber-500 to-orange-500',
      ringClass: 'ring-amber-500/20 border-amber-500/30',
      iconBg: 'bg-amber-500/15',
    },
    {
      label: 'Emails Sent',
      count: sentCount,
      icon: Send,
      accentText: 'text-emerald-300',
      barClass: 'from-emerald-500 to-teal-400',
      ringClass: 'ring-emerald-500/20 border-emerald-500/30',
      iconBg: 'bg-emerald-500/15',
    },
  ];

  const maxCount = Math.max(contactsCount, draftsCount, reviewCount, sentCount, 1);

  return (
    <div className="w-full py-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 relative">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const fillPct = step.count === 0 ? 0 : Math.max(8, Math.round((step.count / maxCount) * 100));
          const conversionPct =
            idx > 0 && steps[idx - 1].count > 0
              ? Math.min(100, Math.round((step.count / steps[idx - 1].count) * 100))
              : null;

          return (
            <div
              key={step.label}
              className="group relative flex flex-col p-4 rounded-2xl bg-zinc-950/60 border border-white/8 hover:border-violet-500/30 transition-all duration-300"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div
                  className={`w-9 h-9 rounded-xl ${step.iconBg} border ${step.ringClass} ring-4 flex items-center justify-center transition-transform duration-300 group-hover:scale-105`}
                >
                  <Icon className={`w-4 h-4 ${step.accentText}`} />
                </div>

                {conversionPct !== null ? (
                  <span className="text-[10px] font-mono font-semibold text-zinc-400 bg-white/5 border border-white/8 px-2 py-0.5 rounded-full">
                    {conversionPct}% conv
                  </span>
                ) : (
                  <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                    Stage 0{idx + 1}
                  </span>
                )}
              </div>

              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  {step.label}
                </span>
                <span className="text-2xl font-extrabold font-mono text-zinc-100 tracking-tight">
                  {step.count}
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${step.barClass} transition-all duration-700`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
