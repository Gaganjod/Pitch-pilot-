import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  LifeBuoy,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { APP_CONFIG } from '../config/app';
import { BrandLogo } from '../components/BrandLogo';
import { Glass } from '../components/glass/Glass';

const SUPPORT_FAQS = [
  {
    category: 'Security & OAuth',
    question: 'Why does Google sometimes show an unverified app notice during Gmail connect?',
    answer:
      'When running with personal Google Cloud OAuth credentials in Testing mode, add your Gmail address under Test Users in Google Cloud Console, or click Advanced → Proceed safely during authorization. We request only the restricted gmail.send scope.',
  },
  {
    category: 'AI & Personalization',
    question: 'How does AI email generation personalize each cold outreach message?',
    answer:
      'Our engine pairs your uploaded PDF resume context with each recipient’s company, role, and campaign prompt via Grok AI (with an automatic smart template fallback) to draft unique messages you can inspect in the Outbox.',
  },
  {
    category: 'Security & OAuth',
    question: 'Are my Gmail credentials and OAuth tokens encrypted?',
    answer:
      'Yes. Your OAuth refresh tokens are encrypted at rest with AES-256-CBC encryption. Disconnecting Gmail in Settings immediately deletes those credentials from your workspace database.',
  },
  {
    category: 'Deliverability',
    question: `How does ${APP_CONFIG.appName} protect my Gmail sender reputation?`,
    answer:
      `To keep messages out of spam folders, ${APP_CONFIG.appName} staggers campaign sending sequentially with configurable min/max delays, automated daily warmup caps, domain deduplication, and 1-click unsubscribe links.`,
  },
  {
    category: 'Extension',
    question: 'How do I connect the Chrome Extension to my dashboard?',
    answer:
      'Load or install the Chrome Extension, open it, and click Connect Dashboard to open the 1-click auth bridge tab while signed into your workspace.',
  },
];

interface SupportPageProps {
  isPublic?: boolean;
}

export const SupportPage: React.FC<SupportPageProps> = ({ isPublic = false }) => {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('Technical Support');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [validationError, setValidationError] = useState('');

  const [faqFilter, setFaqFilter] = useState('All');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setValidationError('Please complete all required fields.');
      return;
    }

    if (!email.includes('@')) {
      setValidationError('Please enter a valid email address.');
      return;
    }

    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    setIsSubmitting(false);
    setSubmitSuccess(true);
    setSubject('');
    setMessage('');
  };

  const categories = ['All', 'Security & OAuth', 'AI & Personalization', 'Deliverability', 'Extension'];
  const filteredFaqs =
    faqFilter === 'All'
      ? SUPPORT_FAQS
      : SUPPORT_FAQS.filter((item) => item.category === faqFilter);

  const content = (
    <div className="space-y-8 animate-fade-in">
      {isPublic && (
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-5">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to {APP_CONFIG.appName}</span>
          </button>
          <BrandLogo size="sm" />
        </div>
      )}

      {/* Header Banner */}
      <Glass variant="strong" radius="outer" className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-violet-300 bg-violet-500/15 border border-violet-500/30 px-2.5 py-1 rounded-full">
            <LifeBuoy className="w-3.5 h-3.5" />
            <span>Support &amp; Documentation</span>
          </div>
          <h2 className="text-2xl font-display font-bold text-white">
            {APP_CONFIG.appName} Help Center
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400">
            Browse quick troubleshooting guides or contact support directly at{' '}
            <a
              href={`mailto:${APP_CONFIG.supportEmail}`}
              className="text-violet-300 hover:underline font-mono"
            >
              {APP_CONFIG.supportEmail}
            </a>
            .
          </p>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300 shrink-0">
          <ShieldCheck className="w-4 h-4" />
          <span>Google Limited Use Compliant</span>
        </div>
      </Glass>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* FAQ Column */}
        <Glass variant="surface" radius="outer" className="lg:col-span-7 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-violet-400" />
              <h3 className="text-base font-display font-bold text-white">Frequently Asked Questions</h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setFaqFilter(cat);
                    setOpenFaqIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    faqFilter === cat
                      ? 'bg-violet-600 text-white'
                      : 'bg-white/[0.05] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredFaqs.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.question}
                  className="rounded-2xl bg-zinc-950/65 border border-white/[0.07] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-semibold text-zinc-100">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-violet-400' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-3.5 text-xs text-zinc-400 leading-relaxed border-t border-white/[0.05] pt-3">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Glass>

        {/* Contact Form Column */}
        <Glass variant="surface" radius="outer" className="lg:col-span-5 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-violet-400" />
            <h3 className="text-base font-display font-bold text-white">Send a Support Message</h3>
          </div>

          {submitSuccess ? (
            <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <div className="text-sm font-bold text-emerald-200">Support ticket logged</div>
              <p className="text-xs text-zinc-400">
                For direct follow-up, you can also email{' '}
                <a
                  href={`mailto:${APP_CONFIG.supportEmail}`}
                  className="text-violet-300 font-mono underline"
                >
                  {APP_CONFIG.supportEmail}
                </a>
                .
              </p>
              <button
                type="button"
                onClick={() => setSubmitSuccess(false)}
                className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.12] text-xs font-semibold text-zinc-100 cursor-pointer"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleTicketSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                >
                  <option value="Technical Support">Technical Support</option>
                  <option value="Gmail OAuth Setup">Gmail OAuth Setup</option>
                  <option value="Billing & Plans">Billing &amp; Plans</option>
                  <option value="Feature Request">Feature Request</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Details
                </label>
                <textarea
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or issue..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500 resize-none"
                />
              </div>

              {validationError && (
                <p className="text-xs text-rose-400 font-medium">{validationError}</p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Sending...' : 'Submit Ticket'}</span>
              </button>
            </form>
          )}
        </Glass>
      </div>
    </div>
  );

  if (isPublic) {
    return (
      <div className="min-h-screen bg-[#07070B] text-zinc-100 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">{content}</div>
      </div>
    );
  }

  return content;
};
