import React, { useRef, useEffect, useState, useMemo } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import {
  SquaresFour,
  Stack,
  Tray,
  FileText,
  ClockCounterClockwise,
  Gear,
  CreditCard,
  Question,
  ShieldWarning,
} from '@phosphor-icons/react';
import {
  X,
  LogOut,
  AlertTriangle,
  ArrowRight,
  Terminal,
  Puzzle,
  Sparkles,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { APP_CONFIG } from '../../config/app';
import { BrandLogo } from '../BrandLogo';

gsap.registerPlugin(Flip);

interface SidebarProps {
  gmailStatus: { connected: boolean; email?: string } | null;
  onLogout?: () => void;
  isPaid?: boolean;
  userRole?: string;
  isOpen?: boolean;
  onClose?: () => void;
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

interface NavItem {
  to: string;
  name: string;
  icon: React.ElementType;
  badge?: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({
  gmailStatus,
  onLogout,
  isPaid,
  userRole,
  isOpen = false,
  onClose,
  currentUser,
}) => {
  const location = useLocation();
  const navContainerRef = useRef<HTMLDivElement>(null);
  const resumeBtnRef = useRef<HTMLAnchorElement>(null);

  const [resumeCount, setResumeCount] = useState<number>(() => {
    try {
      const cached = localStorage.getItem('outreach_resumes_count');
      return cached !== null ? parseInt(cached, 10) : 1;
    } catch {
      return 1;
    }
  });

  const [showResumeWarning, setShowResumeWarning] = useState(false);

  const checkResumes = async () => {
    try {
      const res = await fetch('/api/resumes');
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data?.resumes || [];
        const count = list.length;
        setResumeCount(count);
        try {
          localStorage.setItem('outreach_resumes_count', String(count));
        } catch {
          // ignore storage error
        }
        if (count > 0) {
          setShowResumeWarning(false);
        }
      }
    } catch {
      // ignore network error
    }
  };

  useEffect(() => {
    checkResumes();

    const handleResumesUpdated = () => {
      checkResumes();
    };
    const handleGlobalTrigger = () => {
      setShowResumeWarning(true);
    };

    window.addEventListener('resumesUpdated', handleResumesUpdated);
    window.addEventListener('showResumeWarning', handleGlobalTrigger);
    return () => {
      window.removeEventListener('resumesUpdated', handleResumesUpdated);
      window.removeEventListener('showResumeWarning', handleGlobalTrigger);
    };
  }, []);

  useEffect(() => {
    if (location.pathname === '/resumes') {
      setShowResumeWarning(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!navContainerRef.current) return;
    const state = Flip.getState('.sidebar-active-pill');
    if (state) {
      Flip.from(state, {
        duration: 0.35,
        ease: 'power3.out',
        absolute: false,
      });
    }
  }, [location.pathname]);

  const primaryNav: NavItem[] = useMemo(
    () => [
      { to: '/', name: 'Overview', icon: SquaresFour },
      { to: '/campaigns', name: 'Campaigns', icon: Stack },
      { to: '/outbox', name: 'Review Emails', icon: Tray },
    ],
    []
  );

  const libraryNav: NavItem[] = useMemo(
    () => [
      { to: '/resumes', name: 'Resumes', icon: FileText, badge: resumeCount === 0 ? 'Add' : null },
      { to: '/history', name: 'Sent Emails', icon: ClockCounterClockwise },
      { to: '/logs', name: 'Activity Logs', icon: Terminal },
    ],
    [resumeCount]
  );

  const accountNav: NavItem[] = useMemo(() => {
    const items: NavItem[] = [
      { to: '/settings', name: 'Settings & Safety', icon: Gear },
      { to: '/subscription', name: 'Billing & Plans', icon: CreditCard },
      { to: '/support', name: 'Help & Docs', icon: Question },
    ];
    if (userRole === 'admin' || userRole === 'super_admin') {
      items.push({ to: '/admin-portal', name: 'Admin Panel', icon: ShieldWarning, badge: 'ADMIN' });
    }
    return items;
  }, [userRole]);

  const trialDaysLeft = useMemo(() => {
    const trialEndsAt = currentUser?.trialEndsAt;
    if (!trialEndsAt) return null;
    const diff = new Date(trialEndsAt).getTime() - Date.now();
    if (diff <= 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }, [currentUser?.trialEndsAt]);

  const isTrialUser =
    currentUser &&
    !currentUser.paid &&
    currentUser.role !== 'admin' &&
    currentUser.role !== 'super_admin';

  const renderGroup = (title: string, items: NavItem[]) => (
    <div className="space-y-1">
      <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
        {title}
      </div>
      {items.map((item) => {
        const Icon = item.icon;
        const isResumes = item.to === '/resumes';
        const needsResume = isResumes && (resumeCount === 0 || showResumeWarning);

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            ref={isResumes ? resumeBtnRef : undefined}
            onClick={() => {
              if (isResumes) setShowResumeWarning(false);
              onClose?.();
            }}
            className={({ isActive }) =>
              `group relative flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 ${
                isActive
                  ? 'text-white bg-violet-500/15 border border-violet-500/35 shadow-[0_8px_24px_-8px_rgba(139,92,246,0.4)]'
                  : needsResume
                  ? 'text-amber-300 bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/15'
                  : 'text-zinc-400 border border-transparent hover:text-zinc-100 hover:bg-white/[0.04]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-2.5 min-w-0">
                  {isActive && (
                    <span className="sidebar-active-pill absolute left-0 top-2 bottom-2 w-0.5 rounded-full bg-violet-400" />
                  )}
                  <Icon
                    weight={isActive ? 'fill' : 'regular'}
                    className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                      isActive
                        ? 'text-violet-300'
                        : needsResume
                        ? 'text-amber-400'
                        : 'text-zinc-500 group-hover:text-zinc-200'
                    }`}
                  />
                  <span className="truncate">{item.name}</span>
                </span>

                {item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-bold uppercase tracking-wider shrink-0 ${
                      needsResume
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 bottom-0 z-50 w-72 p-3.5 transition-transform duration-300 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col glass-surface rounded-3xl overflow-hidden">
          {/* Brand Header */}
          <div className="px-4 py-4 flex items-center justify-between border-b border-white/[0.07]">
            <Link to="/" onClick={onClose} className="focus:outline-none">
              <BrandLogo size="sm" subtitle="Outreach OS" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 transition-colors"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Resume Upload Callout when missing or triggered */}
          {(showResumeWarning || resumeCount === 0) && location.pathname !== '/resumes' && (
            <div className="mx-3 mt-3 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2 animate-fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Upload your resume first</span>
                </div>
                {showResumeWarning && (
                  <button
                    type="button"
                    onClick={() => setShowResumeWarning(false)}
                    className="text-amber-300/70 hover:text-amber-200 cursor-pointer"
                    aria-label="Dismiss notice"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-amber-200/80 leading-relaxed">
                AI personalization uses your PDF resume context and attaches it cleanly to outgoing campaigns.
              </p>
              <Link
                to="/resumes"
                onClick={() => {
                  setShowResumeWarning(false);
                  onClose?.();
                }}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200 hover:text-white transition-colors"
              >
                Go to Resumes <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          )}

          {/* Scrollable Nav Links */}
          <nav
            ref={navContainerRef}
            className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
          >
            {renderGroup('Workspace', primaryNav)}
            {renderGroup('Library & History', libraryNav)}
            {renderGroup('System', accountNav)}

            {APP_CONFIG.extensionStoreUrl && (
              <div className="pt-1">
                <a
                  href={APP_CONFIG.extensionStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-violet-500/10 border border-violet-500/25 hover:border-violet-400/50 text-xs font-semibold text-violet-200 transition-all"
                >
                  <span className="flex items-center gap-2">
                    <Puzzle className="w-4 h-4 text-violet-400" />
                    Chrome Extractor
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-violet-400" />
                </a>
              </div>
            )}
          </nav>

          {/* Footer Status & Account Card */}
          <div className="p-3 border-t border-white/[0.07] space-y-2.5 bg-zinc-950/40">
            {/* Gmail Health Mini Pill */}
            <Link
              to="/settings"
              onClick={onClose}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:border-white/15 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    gmailStatus?.connected
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                      : 'bg-amber-400 animate-pulse'
                  }`}
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {gmailStatus?.connected ? 'Gmail Connected' : 'Gmail Needed'}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-200 truncate">
                    {gmailStatus?.connected ? gmailStatus.email : 'Click to connect'}
                  </div>
                </div>
              </div>
              {gmailStatus?.connected && (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              )}
            </Link>

            {/* Subscription / Trial Badge */}
            {isTrialUser ? (
              <Link
                to="/subscription"
                onClick={onClose}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-violet-600/20 to-indigo-600/20 border border-violet-500/30 hover:border-violet-400/50 transition-all"
              >
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                  <div>
                    <div className="text-[11px] font-bold text-violet-100">
                      {trialDaysLeft !== null && trialDaysLeft > 0
                        ? `Free Trial · ${trialDaysLeft}d left`
                        : 'Upgrade Plan'}
                    </div>
                    <div className="text-[10px] text-violet-300/80">
                      Unlock unlimited outreach
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-violet-300 shrink-0" />
              </Link>
            ) : (
              isPaid && (
                <Link
                  to="/subscription"
                  onClick={onClose}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-300"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    Pro Plan Active
                  </span>
                  <span className="text-[10px] font-mono uppercase text-emerald-400/80">
                    {currentUser?.plan || 'PRO'}
                  </span>
                </Link>
              )
            )}

            {/* User Row & Logout */}
            <div className="flex items-center justify-between gap-2 px-2 pt-1">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-200 truncate">
                  {currentUser?.email || 'Workspace User'}
                </div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                  {userRole === 'super_admin' || userRole === 'admin' ? 'Administrator' : 'Member'}
                </div>
              </div>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign out"
                  className="p-2 rounded-xl text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
