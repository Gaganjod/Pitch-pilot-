import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Resume, Settings } from '../types';
import { Glass } from '../components/glass/Glass';

export const Resumes: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const [uploadName, setUploadName] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [viewingResume, setViewingResume] = useState<Resume | null>(null);
  const [previewBlobUrl, setPreviewBlobUrl] = useState<string | null>(null);

  const [editingResume, setEditingResume] = useState<Resume | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const syncSidebarCount = (count: number) => {
    try {
      localStorage.setItem('outreach_resumes_count', String(count));
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent('resumesUpdated'));
  };

  const fetchData = async (retries = 1) => {
    try {
      const [resRes, setRes] = await Promise.all([
        fetch('/api/resumes'),
        fetch('/api/settings'),
      ]);

      if (resRes.ok) {
        const resData = await resRes.json();
        const list = Array.isArray(resData)
          ? resData
          : resData?.resumes && Array.isArray(resData.resumes)
          ? resData.resumes
          : [];
        setResumes(list);
        syncSidebarCount(list.length);
      } else if (retries > 0) {
        setTimeout(() => fetchData(retries - 1), 800);
      } else {
        setResumes([]);
        syncSidebarCount(0);
      }

      if (setRes.ok) {
        const setData = await setRes.json();
        setSettings(setData);
      }
    } catch (err) {
      console.error('Failed to fetch resumes:', err);
      if (retries > 0) {
        setTimeout(() => fetchData(retries - 1), 800);
      } else {
        setResumes([]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenResume = (resume: Resume) => {
    if (resume.fileContent) {
      try {
        const byteCharacters = atob(resume.fileContent);
        const byteNumbers = new Uint8Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const blob = new Blob([byteNumbers], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        setPreviewBlobUrl(url);
        setViewingResume(resume);
        return;
      } catch (err) {
        console.warn('Could not decode fileContent as base64', err);
      }
    }
    setPreviewBlobUrl(`/api/resumes/${resume.id}/file`);
    setViewingResume(resume);
  };

  const handleCloseViewer = () => {
    if (previewBlobUrl && previewBlobUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewBlobUrl);
    }
    setPreviewBlobUrl(null);
    setViewingResume(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadFile(file);
      if (!uploadName) {
        setUploadName(file.name.replace(/\.pdf$/i, ''));
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type === 'application/pdf') {
      setUploadFile(file);
      if (!uploadName) {
        setUploadName(file.name.replace(/\.pdf$/i, ''));
      }
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    setIsUploading(true);
    setFeedbackMsg(null);
    const formData = new FormData();
    formData.append('resume', uploadFile);
    formData.append('name', uploadName || uploadFile.name.replace(/\.pdf$/i, ''));
    formData.append('description', uploadDescription);

    try {
      const response = await fetch('/api/resumes', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to upload resume');

      setUploadFile(null);
      setUploadName('');
      setUploadDescription('');
      setFeedbackMsg('Resume uploaded and parsed successfully.');
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Upload error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleEditClick = (resume: Resume) => {
    setEditingResume(resume);
    setEditName(resume.name);
    setEditDescription(resume.description || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResume) return;

    try {
      const response = await fetch(`/api/resumes/${editingResume.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          description: editDescription,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save changes');
      setEditingResume(null);
      await fetchData();
    } catch (err: any) {
      alert(err.message || 'Update failed');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this resume permanently?')) return;
    try {
      await fetch(`/api/resumes/${id}`, { method: 'DELETE' });
      await fetchData();
    } catch (err) {
      console.error('Failed to delete resume', err);
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...settings,
          defaultResumeId: id,
        }),
      });
      if (!response.ok) throw new Error('Failed to set default resume');
      await fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <Glass variant="surface" radius="outer" className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-display font-bold text-zinc-100">Resume &amp; Pitch Library</h2>
            <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold text-violet-300">
              {resumes.length} PDF{resumes.length === 1 ? '' : 's'}
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Upload PDF resumes or company capability decks. AI uses extracted text for personalization and attaches the PDF automatically.
          </p>
        </div>

        {feedbackMsg && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}
      </Glass>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload Column */}
        <Glass variant="surface" radius="outer" className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <h3 className="text-base font-display font-bold text-white">Upload New PDF</h3>
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center p-6 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center ${
                isDragging
                  ? 'border-violet-400 bg-violet-500/15'
                  : uploadFile
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-white/15 bg-zinc-950/60 hover:border-violet-500/40 hover:bg-zinc-900/70'
              }`}
            >
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <Upload
                className={`w-7 h-7 mb-2 ${
                  uploadFile ? 'text-emerald-400' : 'text-violet-400'
                }`}
              />
              {uploadFile ? (
                <>
                  <span className="text-xs font-bold text-emerald-200 truncate max-w-full">
                    {uploadFile.name}
                  </span>
                  <span className="text-[11px] text-emerald-300/75 mt-1">
                    {(uploadFile.size / 1024).toFixed(0)} KB · Click or drop to replace
                  </span>
                </>
              ) : (
                <>
                  <span className="text-xs font-semibold text-zinc-200">
                    Drag &amp; drop PDF or click to browse
                  </span>
                  <span className="text-[11px] text-zinc-500 mt-1">PDF up to 5 MB</span>
                </>
              )}
            </label>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Profile Name
              </label>
              <input
                type="text"
                value={uploadName}
                onChange={(e) => setUploadName(e.target.value)}
                placeholder="e.g. Full-Stack Engineer Resume"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Target Role / Notes (Optional)
              </label>
              <input
                type="text"
                value={uploadDescription}
                onChange={(e) => setUploadDescription(e.target.value)}
                placeholder="e.g. Backend systems & TypeScript highlights"
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            <button
              type="submit"
              disabled={!uploadFile || isUploading}
              className="w-full py-2.5 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/25 transition-all cursor-pointer disabled:opacity-45"
            >
              {isUploading ? 'Uploading & Parsing PDF...' : 'Save to Library'}
            </button>
          </form>
        </Glass>

        {/* Saved Resumes Grid */}
        <div className="lg:col-span-7 space-y-4">
          {isLoading ? (
            <Glass variant="surface" radius="outer" className="p-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
              <div className="w-6 h-6 rounded-full border-2 border-zinc-800 border-t-violet-500 animate-spin" />
              <span className="text-xs">Loading resume library...</span>
            </Glass>
          ) : resumes.length === 0 ? (
            <Glass variant="surface" radius="outer" className="p-12 text-center space-y-2">
              <FileText className="w-9 h-9 text-zinc-600 mx-auto" />
              <h3 className="text-sm font-bold text-zinc-200">No resumes uploaded yet</h3>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                Upload your first PDF resume on the left so AI drafts can reference your experience and attach automatically.
              </p>
            </Glass>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {resumes.map((resume) => {
                const isDefault = settings?.defaultResumeId === resume.id;
                return (
                  <Glass
                    key={resume.id}
                    variant="surface"
                    radius="outer"
                    className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isDefault ? 'border-violet-500/45 shadow-[0_14px_40px_-14px_rgba(139,92,246,0.35)]' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                          isDefault
                            ? 'bg-violet-500/20 border-violet-500/35 text-violet-300'
                            : 'bg-zinc-900 border-white/10 text-zinc-400'
                        }`}
                      >
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-bold text-zinc-100 truncate">{resume.name}</h4>
                          {isDefault && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/20 border border-violet-500/35 text-[10px] font-bold text-violet-300">
                              <Star className="w-3 h-3 fill-current" />
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 truncate">
                          {resume.description || resume.filePath?.split(/[\\/]/).pop() || 'PDF Attachment'}
                        </p>
                        <div className="text-[11px] font-mono text-zinc-500">
                          Added {new Date(resume.uploadedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefault(resume.id)}
                          className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-violet-600/25 border border-white/10 hover:border-violet-500/40 text-[11px] font-semibold text-zinc-300 hover:text-violet-200 transition-colors cursor-pointer"
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenResume(resume)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-[11px] font-semibold text-violet-200 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditClick(resume)}
                        title="Edit details"
                        className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-zinc-300 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(resume.id)}
                        title="Delete resume"
                        className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </Glass>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Edit Metadata Modal */}
      {editingResume && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <Glass variant="strong" radius="outer" className="max-w-md w-full p-6 space-y-4 border border-white/15">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h3 className="text-base font-display font-bold text-white">Edit Resume Details</h3>
              <button
                type="button"
                onClick={() => setEditingResume(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Description
                </label>
                <input
                  type="text"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 focus:outline-none focus:border-violet-500"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingResume(null)}
                  className="px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </Glass>
        </div>
      )}

      {/* PDF Preview Modal */}
      {viewingResume && previewBlobUrl && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <Glass variant="strong" radius="outer" className="max-w-4xl w-full h-[85vh] p-5 flex flex-col gap-4 border border-white/15">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div>
                <h3 className="text-base font-display font-bold text-white">{viewingResume.name}</h3>
                <p className="text-xs text-zinc-400 font-mono">
                  {viewingResume.filePath?.split(/[\\/]/).pop() || 'resume.pdf'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.open(previewBlobUrl, '_blank')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  New Tab
                </button>
                <button
                  type="button"
                  onClick={handleCloseViewer}
                  className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 rounded-2xl overflow-hidden bg-zinc-950 border border-white/10">
              <iframe src={previewBlobUrl} className="w-full h-full border-0" title={viewingResume.name} />
            </div>
          </Glass>
        </div>
      )}
    </div>
  );
};
