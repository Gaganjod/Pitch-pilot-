import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Menu,
  Mail,
  CheckCircle2,
  AlertTriangle,
  Settings,
  Rocket,
  ChevronDown,
} from 'lucide-react';

interface IslandHeaderProps {
  title: string;
  gmailStatus: { connected: boolean; email?: string } | null;
  onMenuClick?: () => void;
}

export const IslandHeader: React.FC<IslandHeaderProps> = ({
  title,
  gmailStatus,
  onMenuClick,
}) => {
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isAtTop, setIsAtTop] = useState(true);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsAtTop(window.scrollY < 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header
      className={`sticky top-3 z-30 transition-all duration-300 ${
        isAtTop ? 'translate-y-0 opacity-100' : 'translate-y-0 opacity-95'
      }`}
    >
      <div className="glass-pill rounded-2xl px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3">
        {/* Left: Mobile drawer button + Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              className="lg:hidden p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-zinc-200 transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:inline-block w-1.5 h-5 rounded-full bg-gradient-to-b from-violet-400 to-indigo-500" />
            <h1 className="text-base sm:text-lg font-display font-bold tracking-tight text-zinc-100 truncate">
              {title}
            </h1>
          </div>
        </div>

        {/* Right: Gmail Sender Status Pill + Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setIsPopoverOpen((prev) => !prev)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
              gmailStatus?.connected
                ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/15'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300 hover:bg-amber-500/15'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                gmailStatus?.connected
                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                  : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span className="hidden sm:inline truncate max-w-[180px]">
              {gmailStatus?.connected
                ? gmailStatus.email || 'Gmail Ready'
                : 'Connect Gmail'}
            </span>
            <span className="sm:hidden">
              {gmailStatus?.connected ? 'Gmail On' : 'Connect'}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 opacity-75 transition-transform ${
                isPopoverOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {isPopoverOpen && (
            <div className="absolute right-0 mt-2.5 w-72 rounded-2xl glass-surface-strong p-4 shadow-2xl border border-white/12 z-50 animate-fade-in">
              <div className="flex items-start gap-3 pb-3 border-b border-white/[0.08]">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                    gmailStatus?.connected
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                  }`}
                >
                  {gmailStatus?.connected ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-zinc-100">
                    {gmailStatus?.connected ? 'Gmail Connected' : 'Gmail Not Connected'}
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-0.5 break-all">
                    {gmailStatus?.connected
                      ? gmailStatus.email
                      : 'Authorize Google OAuth to dispatch campaigns from your inbox.'}
                  </div>
                </div>
              </div>

              <div className="pt-3 flex flex-col gap-1.5">
                <Link
                  to="/settings"
                  onClick={() => setIsPopoverOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-zinc-200 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Settings className="w-3.5 h-3.5 text-violet-400" />
                    Sender Settings
                  </span>
                  <Mail className="w-3.5 h-3.5 text-zinc-500" />
                </Link>

                <Link
                  to="/campaigns"
                  onClick={() => setIsPopoverOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors shadow-lg shadow-violet-600/20"
                >
                  <span className="flex items-center gap-2">
                    <Rocket className="w-3.5 h-3.5" />
                    Open Campaigns
                  </span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
