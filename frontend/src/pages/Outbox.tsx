import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  Inbox,
  RefreshCw,
  Save,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { Campaign, Contact } from '../types';
import { Glass } from '../components/glass/Glass';

export const Outbox: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampId, setSelectedCampId] = useState<number | string>('all');
  const [queue, setQueue] = useState<Contact[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/campaigns');
      if (!res.ok) return;
      const data = await res.json();
      setCampaigns(
        Array.isArray(data)
          ? data
          : data?.campaigns && Array.isArray(data.campaigns)
          ? data.campaigns
          : []
      );
    } catch (err) {
      console.error('Failed to fetch campaigns', err);
    }
  };

  const fetchQueue = async () => {
    setIsLoading(true);
    try {
      if (selectedCampId !== 'all') {
        const res = await fetch(`/api/campaigns/${selectedCampId}`);
        if (!res.ok) {
          setQueue([]);
          return;
        }
        const data = await res.json();
        const filtered = (Array.isArray(data.contacts) ? data.contacts : []).filter(
          (c: Contact) => c.status === 'READY_TO_SEND' || c.status === 'FAILED'
        );
        setQueue(filtered);
      } else {
        const res = await fetch('/api/campaigns');
        if (!res.ok) {
          setQueue([]);
          return;
        }
        const data = await res.json();
        const campList: Campaign[] = Array.isArray(data)
          ? data
          : data?.campaigns && Array.isArray(data.campaigns)
          ? data.campaigns
          : [];

        let allReady: Contact[] = [];
        for (const camp of campList) {
          const detailsRes = await fetch(`/api/campaigns/${camp.id}`);
          if (!detailsRes.ok) continue;
          const details = await detailsRes.json();
          const ready = (Array.isArray(details?.contacts) ? details.contacts : []).filter(
            (c: Contact) => c.status === 'READY_TO_SEND' || c.status === 'FAILED'
          );
          allReady = [...allReady, ...ready];
        }
        setQueue(allReady);
      }
      setCurrentIndex(0);
    } catch (err) {
      console.error('Failed to load outbox queue', err);
      setQueue([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  useEffect(() => {
    fetchQueue();
  }, [selectedCampId]);

  const currentContact = queue[currentIndex] || null;

  useEffect(() => {
    if (currentContact) {
      setSubject(currentContact.emailSubject || '');
      setBody(currentContact.emailBody || '');
    } else {
      setSubject('');
      setBody('');
    }
    setActionMsg(null);
  }, [currentIndex, queue]);

  const handleSaveEdits = async () => {
    if (!currentContact) return;
    setIsUpdating(true);
    setActionMsg(null);

    try {
      const response = await fetch(`/api/contacts/${currentContact.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailSubject: subject,
          emailBody: body,
          status: 'READY_TO_SEND',
        }),
      });

      if (!response.ok) throw new Error('Failed to save');

      const updatedQueue = [...queue];
      updatedQueue[currentIndex] = {
        ...currentContact,
        emailSubject: subject,
        emailBody: body,
        status: 'READY_TO_SEND',
      };
      setQueue(updatedQueue);
      setActionMsg('Draft changes saved and marked Ready to Send.');
    } catch (err: any) {
      alert(err.message || 'Error saving draft');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!currentContact) return;
    setIsUpdating(true);
    setActionMsg(null);

    try {
      const response = await fetch(`/api/contacts/${currentContact.id}/regenerate`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to regenerate email');

      setSubject(data.emailSubject || '');
      setBody(data.emailBody || '');

      const updatedQueue = [...queue];
      updatedQueue[currentIndex] = data;
      setQueue(updatedQueue);
      setActionMsg('Fresh AI draft generated.');
    } catch (err: any) {
      alert(err.message || 'AI regeneration failed');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleSkip = async () => {
    if (!currentContact) return;
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/contacts/${currentContact.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'SKIPPED' }),
      });

      if (!response.ok) throw new Error('Failed to skip contact');

      const updatedQueue = queue.filter((_, idx) => idx !== currentIndex);
      setQueue(updatedQueue);
      if (currentIndex >= updatedQueue.length && currentIndex > 0) {
        setCurrentIndex(updatedQueue.length - 1);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to skip contact');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteCurrentContact = async () => {
    if (!currentContact) return;
    if (!window.confirm(`Delete contact email ${currentContact.email}?`)) return;
    setIsUpdating(true);

    try {
      const response = await fetch(`/api/contacts/${currentContact.id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete contact');

      const updatedQueue = queue.filter((_, idx) => idx !== currentIndex);
      setQueue(updatedQueue);
      if (currentIndex >= updatedQueue.length && currentIndex > 0) {
        setCurrentIndex(updatedQueue.length - 1);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete contact');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteAllFailed = async () => {
    const failedCount = queue.filter(
      (c) => c.status === 'FAILED' || c.status === 'SKIPPED'
    ).length;
    if (failedCount === 0) {
      alert('No failed or skipped contacts in queue.');
      return;
    }
    if (!window.confirm(`Delete all ${failedCount} failed/skipped contact emails?`)) return;

    try {
      let url = '/api/contacts/failed';
      if (selectedCampId !== 'all') {
        url = `/api/campaigns/${selectedCampId}/failed-contacts`;
      }
      const response = await fetch(url, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to delete failed contacts');

      await fetchQueue();
    } catch (err: any) {
      alert(err.message || 'Failed to cleanup queue');
    }
  };

  const handleCopyToClipboard = async () => {
    const text = `Subject: ${subject}\n\n${body}`;
    if (!navigator.clipboard) {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
    } else {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const failedQueueCount = queue.filter((c) => c.status === 'FAILED').length;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Bar */}
      <Glass variant="surface" radius="outer" className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-display font-bold text-zinc-100">Outbox Review Queue</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[11px] font-mono font-bold text-violet-300">
              {queue.length} pending
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Inspect, personalize, or regenerate generated outreach emails before campaign dispatch.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCampId}
            onChange={(e) => setSelectedCampId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
          >
            <option value="all">All Campaigns</option>
            {campaigns.map((camp) => (
              <option key={camp.id} value={camp.id}>
                {camp.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchQueue}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-violet-400' : ''}`} />
            Refresh
          </button>

          {failedQueueCount > 0 && (
            <button
              type="button"
              onClick={handleDeleteAllFailed}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-semibold text-rose-300 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear {failedQueueCount} Failed
            </button>
          )}
        </div>
      </Glass>

      {isLoading ? (
        <Glass variant="surface" radius="outer" className="p-14 flex flex-col items-center justify-center gap-3 text-zinc-400">
          <div className="w-7 h-7 rounded-full border-2 border-zinc-800 border-t-violet-500 animate-spin" />
          <span className="text-xs">Loading review queue...</span>
        </Glass>
      ) : !currentContact ? (
        <Glass variant="surface" radius="outer" className="p-14 text-center space-y-2">
          <Inbox className="w-10 h-10 text-zinc-600 mx-auto" />
          <h3 className="text-base font-display font-bold text-zinc-200">Review queue is empty</h3>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Generate AI or template drafts inside any campaign and they will appear here for human-in-the-loop review.
          </p>
        </Glass>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Queue Navigator */}
          <Glass variant="surface" radius="outer" className="lg:col-span-4 p-4 space-y-3 max-h-[640px] overflow-y-auto">
            <div className="flex items-center justify-between px-2 pb-2 border-b border-white/[0.07]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Recipients ({queue.length})
              </span>
              <span className="text-[11px] font-mono text-violet-300">
                #{currentIndex + 1} / {queue.length}
              </span>
            </div>

            <div className="space-y-1.5">
              {queue.map((contact, idx) => {
                const isSelected = idx === currentIndex;
                return (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-violet-500/15 border-violet-500/40 shadow-md shadow-violet-900/20'
                        : 'bg-zinc-950/50 border-white/[0.06] hover:border-white/15 hover:bg-white/[0.03]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-100 truncate">
                        {[contact.firstName, contact.lastName].filter(Boolean).join(' ') || contact.email}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase shrink-0 ${
                          contact.status === 'FAILED'
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                        }`}
                      >
                        {contact.status === 'FAILED' ? 'Failed' : 'Ready'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400 truncate mt-0.5">
                      {contact.email}
                    </div>
                    {(contact.company || contact.role) && (
                      <div className="text-[10px] text-zinc-500 truncate mt-1">
                        {[contact.role, contact.company].filter(Boolean).join(' · ')}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </Glass>

          {/* Right Draft Editor */}
          <Glass variant="strong" radius="outer" className="lg:col-span-8 p-6 space-y-5">
            {/* Recipient Header & Stepper */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-display font-bold text-white">
                    {[currentContact.firstName, currentContact.lastName].filter(Boolean).join(' ') ||
                      currentContact.email}
                  </h3>
                  {currentContact.status === 'FAILED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-[10px] font-bold text-rose-300">
                      <AlertCircle className="w-3 h-3" />
                      Previous send failed
                    </span>
                  )}
                </div>
                <p className="text-xs font-mono text-zinc-400">
                  {currentContact.email}
                  {currentContact.company ? ` · ${currentContact.company}` : ''}
                  {currentContact.role ? ` (${currentContact.role})` : ''}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  disabled={currentIndex === 0}
                  className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-zinc-200 disabled:opacity-35 cursor-pointer"
                  aria-label="Previous contact"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono text-zinc-400 px-1.5">
                  {currentIndex + 1} / {queue.length}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => Math.min(queue.length - 1, prev + 1))}
                  disabled={currentIndex >= queue.length - 1}
                  className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-zinc-200 disabled:opacity-35 cursor-pointer"
                  aria-label="Next contact"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {currentContact.status === 'FAILED' && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 font-mono">
                Previous delivery attempt failed. Review or regenerate below and click Save &amp; Set Ready to queue for retry.
              </div>
            )}

            {actionMsg && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
                {actionMsg}
              </div>
            )}

            {/* Subject & Body */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    Subject Line
                  </label>
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    disabled={isUpdating}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-[11px] font-semibold text-violet-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Cpu className="w-3.5 h-3.5" />
                    Regenerate with AI
                  </button>
                </div>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs sm:text-sm text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Message Body
                </label>
                <textarea
                  rows={12}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono leading-relaxed text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyToClipboard}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCurrentContact}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-semibold text-rose-300 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSkip}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer disabled:opacity-50"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>Skip Contact</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdits}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isUpdating ? 'Saving...' : 'Save & Set Ready'}</span>
                </button>
              </div>
            </div>
          </Glass>
        </div>
      )}
    </div>
  );
};
