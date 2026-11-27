import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  FileSpreadsheet,
  Link2,
  Plus,
  Search,
  Share2,
  Sparkles,
  Upload,
  UserPlus,
} from 'lucide-react';
import { APP_CONFIG } from '../config/app';

interface ImportWizardProps {
  campaignId: number;
  onImportComplete: () => void;
  initialShareCode?: string;
}

type TabType = 'csv' | 'paste' | 'manual' | 'shared';

export const ImportWizard: React.FC<ImportWizardProps> = ({
  campaignId,
  onImportComplete,
  initialShareCode,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>(initialShareCode ? 'shared' : 'csv');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [pasteText, setPasteText] = useState('');

  const [shareInput, setShareInput] = useState(initialShareCode || '');
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [sharedPreview, setSharedPreview] = useState<{
    campaignName: string;
    campaignDescription?: string;
    totalContacts: number;
    contactsPreview: any[];
  } | null>(null);

  const [statusMsg, setStatusMsg] = useState<{
    type: 'success' | 'error';
    text: string;
    details?: { imported: number; duplicates: number; skipped: number };
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      email: '',
      company: '',
      firstName: '',
      lastName: '',
      title: '',
      phone: '',
      linkedin: '',
      country: '',
    },
  });

  const handleLoadSharedPreview = async (codeOverride?: string) => {
    const raw = (codeOverride ?? shareInput).trim();
    if (!raw) return;

    let clean = raw;
    try {
      if (raw.includes('import_share=')) {
        const match = raw.match(/import_share=([^&\s]+)/);
        if (match && match[1]) clean = match[1];
      }
    } catch {
      // keep raw
    }

    setIsLoadingPreview(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/campaigns/share-preview/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load shared campaign');
      setSharedPreview(data);
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err.message || 'Invalid or expired share link/code.',
      });
      setSharedPreview(null);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  useEffect(() => {
    if (initialShareCode) {
      setShareInput(initialShareCode);
      setActiveTab('shared');
      handleLoadSharedPreview(initialShareCode);
    }
  }, [initialShareCode]);

  const handleImportShared = async () => {
    if (!shareInput.trim()) return;
    setIsSubmitting(true);
    setStatusMsg(null);

    try {
      const response = await fetch('/api/campaigns/import-shared', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shareToken: shareInput.trim(),
          targetCampaignId: campaignId,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to import shared campaign');

      setStatusMsg({
        type: 'success',
        text: 'Shared campaign contacts imported successfully.',
        details: {
          imported: data.imported || 0,
          duplicates: data.duplicates || 0,
          skipped: data.skipped || 0,
        },
      });
      setShareInput('');
      setSharedPreview(null);
      onImportComplete();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to import shared pack.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCsvUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) return;

    setIsSubmitting(true);
    setStatusMsg(null);
    const formData = new FormData();
    formData.append('file', csvFile);
    formData.append('campaignId', campaignId.toString());

    try {
      const response = await fetch('/api/contacts/import-csv', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to import CSV');

      setStatusMsg({
        type: 'success',
        text: 'CSV imported successfully.',
        details: {
          imported: data.imported || 0,
          duplicates: data.duplicates || 0,
          skipped: data.skipped || 0,
        },
      });
      setCsvFile(null);
      onImportComplete();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'CSV upload error.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasteImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteText.trim()) return;

    setIsSubmitting(true);
    setStatusMsg(null);
    try {
      const response = await fetch('/api/contacts/import-paste', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailsText: pasteText,
          campaignId,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to import pasted emails');

      setStatusMsg({
        type: 'success',
        text: 'Contacts parsed and imported.',
        details: {
          imported: data.imported || 0,
          duplicates: data.duplicates || 0,
          skipped: data.skipped || 0,
        },
      });
      setPasteText('');
      onImportComplete();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Import error.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmitManual = async (formData: any) => {
    setIsSubmitting(true);
    setStatusMsg(null);

    try {
      const response = await fetch('/api/contacts/import-manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId,
          ...formData,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to add contact');

      setStatusMsg({
        type: 'success',
        text: `Successfully added ${data.email}.`,
        details: {
          imported: 1,
          duplicates: data.duplicateStatus ? 1 : 0,
          skipped: 0,
        },
      });
      reset();
      onImportComplete();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.message || 'Failed to add contact.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const tabs: { id: TabType; label: string; icon: React.ElementType }[] = [
    { id: 'csv', label: 'CSV Upload', icon: FileSpreadsheet },
    { id: 'paste', label: 'Paste List', icon: ClipboardPaste },
    { id: 'manual', label: 'Single Entry', icon: UserPlus },
    { id: 'shared', label: 'Share Link', icon: Share2 },
  ];

  const sharePlaceholderHost = APP_CONFIG.appUrl.replace(/^https?:\/\//, '');

  return (
    <div className="space-y-4">
      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-zinc-950/80 border border-white/[0.08]">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setStatusMsg(null);
              }}
              className={`flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? 'bg-violet-600 text-white shadow-md shadow-violet-600/25'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {statusMsg && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
            statusMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-200'
              : 'bg-rose-500/10 border-rose-500/25 text-rose-200'
          }`}
        >
          {statusMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <div className="font-semibold">{statusMsg.text}</div>
            {statusMsg.details && (
              <div className="text-[11px] font-mono text-zinc-400">
                Imported: {statusMsg.details.imported} · Duplicates: {statusMsg.details.duplicates} · Skipped: {statusMsg.details.skipped}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CSV Upload */}
      {activeTab === 'csv' && (
        <form onSubmit={handleCsvUpload} className="space-y-4">
          <label className="flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed border-white/15 hover:border-violet-500/45 bg-zinc-950/60 cursor-pointer text-center transition-colors">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            <Upload className={`w-6 h-6 mb-2 ${csvFile ? 'text-emerald-400' : 'text-violet-400'}`} />
            {csvFile ? (
              <span className="text-xs font-bold text-emerald-300">{csvFile.name}</span>
            ) : (
              <>
                <span className="text-xs font-semibold text-zinc-200">
                  Choose a CSV file with contact columns
                </span>
                <span className="text-[11px] text-zinc-500 mt-1">
                  Supports Email, Name, First Name, Company, Title, LinkedIn
                </span>
              </>
            )}
          </label>
          <button
            type="submit"
            disabled={!csvFile || isSubmitting}
            className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-45"
          >
            {isSubmitting ? 'Importing CSV...' : 'Upload & Import Contacts'}
          </button>
        </form>
      )}

      {/* Paste List */}
      {activeTab === 'paste' && (
        <form onSubmit={handlePasteImport} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Paste Emails or Text Block
            </label>
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'founders@company.com\nMaya Lin <maya@startup.io>, Hiring Manager @ Acme'}
              className="w-full p-3.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
            />
          </div>
          <button
            type="submit"
            disabled={!pasteText.trim() || isSubmitting}
            className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-45"
          >
            {isSubmitting ? 'Extracting Contacts...' : 'Extract & Import'}
          </button>
        </form>
      )}

      {/* Manual Entry */}
      {activeTab === 'manual' && (
        <form onSubmit={handleSubmit(onSubmitManual)} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1 sm:col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Email Address *
              </label>
              <input
                type="email"
                placeholder="recipient@company.com"
                {...register('email', { required: 'Email address is required' })}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
              {errors.email && (
                <p className="text-[11px] text-rose-400">{errors.email.message as string}</p>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                First Name
              </label>
              <input
                type="text"
                placeholder="Maya"
                {...register('firstName')}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Last Name
              </label>
              <input
                type="text"
                placeholder="Lin"
                {...register('lastName')}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Company
              </label>
              <input
                type="text"
                placeholder="NovaStack Inc."
                {...register('company')}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Role / Title
              </label>
              <input
                type="text"
                placeholder="Head of Engineering"
                {...register('title')}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                LinkedIn URL
              </label>
              <input
                type="text"
                placeholder="https://linkedin.com/in/..."
                {...register('linkedin')}
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Country / Phone
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="India / US"
                  {...register('country')}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
                />
                <input
                  type="text"
                  placeholder="+1 ..."
                  {...register('phone')}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-45"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isSubmitting ? 'Adding...' : 'Add Contact to Campaign'}</span>
          </button>
        </form>
      )}

      {/* Shared Campaign Link Import */}
      {activeTab === 'shared' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Link2 className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={shareInput}
                onChange={(e) => setShareInput(e.target.value)}
                placeholder={`e.g. https://${sharePlaceholderHost}/campaigns?import_share=... or token`}
                className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-zinc-950/80 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
              />
            </div>
            <button
              type="button"
              onClick={() => handleLoadSharedPreview()}
              disabled={!shareInput.trim() || isLoadingPreview}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-100 cursor-pointer disabled:opacity-45"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{isLoadingPreview ? 'Checking...' : 'Preview'}</span>
            </button>
          </div>

          {sharedPreview && (
            <div className="p-4 rounded-2xl bg-zinc-950/75 border border-violet-500/30 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                    <Sparkles className="w-3 h-3" />
                    Shared {APP_CONFIG.appName} Pack
                  </div>
                  <h4 className="text-sm font-bold text-white mt-0.5">
                    {sharedPreview.campaignName}
                  </h4>
                  {sharedPreview.campaignDescription && (
                    <p className="text-xs text-zinc-400 mt-0.5">
                      {sharedPreview.campaignDescription}
                    </p>
                  )}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-[11px] font-mono text-emerald-300 shrink-0">
                  {sharedPreview.totalContacts} leads
                </span>
              </div>

              <button
                type="button"
                onClick={handleImportShared}
                disabled={isSubmitting}
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-45"
              >
                {isSubmitting ? 'Importing Contacts...' : 'Import Into This Campaign'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
