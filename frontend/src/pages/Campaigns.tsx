import React, { useEffect, useState, useRef } from 'react';
import { 
  Plus, 
  Trash2, 
  Play, 
  Pause, 
  RotateCcw, 
  Cpu, 
  ArrowLeft, 
  UserMinus,
  Sparkles,
  Edit,
  MailQuestion,
  Zap,
  CheckCircle2,
  Search,
  X,
  Mail,
  Download,
  Share2,
  Copy,
  Check,
  FileSpreadsheet,
  ExternalLink,
  Loader2,
  AlertCircle,
  FastForward,
  Ban
} from 'lucide-react';
import { Campaign, Contact, Resume } from '../types';
import { ImportWizard } from '../components/ImportWizard';
import { APP_CONFIG } from '../config/app';

export const Campaigns: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedCampId, setSelectedCampId] = useState<number | null>(null);
  const [campaignDetails, setCampaignDetails] = useState<Campaign | null>(null);

  // Search & filter states
  const [campaignSearch, setCampaignSearch] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [contactStatusFilter, setContactStatusFilter] = useState('ALL');

  // Share & Export states
  const [shareModalCampaign, setShareModalCampaign] = useState<{ id: number; name: string; contactsCount?: number } | null>(null);
  const [shareToken, setShareToken] = useState<string>('');
  const [isGeneratingShare, setIsGeneratingShare] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedEmails, setCopiedEmails] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  // Import Shared Campaign Modal states
  const [showImportSharedModal, setShowImportSharedModal] = useState(false);
  const [importShareInput, setImportShareInput] = useState('');
  const [sharedPreviewData, setSharedPreviewData] = useState<any | null>(null);
  const [isLoadingSharedPreview, setIsLoadingSharedPreview] = useState(false);
  const [isImportingShared, setIsImportingShared] = useState(false);
  const [newImportCampName, setNewImportCampName] = useState('');
  
  // Contact list pagination state (50 contacts per batch for smooth scrolling)
  const [visibleContactsCount, setVisibleContactsCount] = useState(50);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  
  // Create campaign modal form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newResumeId, setNewResumeId] = useState<number | null>(null);
  const [newTemplateType, setNewTemplateType] = useState<'SAVED_TEMPLATE'>('SAVED_TEMPLATE');
  const [newTemplateSubject, setNewTemplateSubject] = useState('Opportunities at {company} - {role} Application');
  const [newTemplateBody, setNewTemplateBody] = useState('Hi {firstName},\n\nI have been following your engineering team at {company} and would love to express interest in the {role} role.\n\nI have attached my resume for your review. You can view my portfolio at {portfolio} and GitHub at {github}.\n\nBest regards,\n{name}');
  const [newAutoSendExtension, setNewAutoSendExtension] = useState(false);
  const [newAutoRemoveGmailExtension, setNewAutoRemoveGmailExtension] = useState(true);
  const [newExcludedEmails, setNewExcludedEmails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit campaign settings state
  const [showSettingsEdit, setShowSettingsEdit] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editResumeId, setEditResumeId] = useState<number | null>(null);
  const [editTemplateType, setEditTemplateType] = useState<string>('SAVED_TEMPLATE');
  const [editTemplateSubject, setEditTemplateSubject] = useState('');
  const [editTemplateBody, setEditTemplateBody] = useState('');
  const [editAutoSendExtension, setEditAutoSendExtension] = useState(false);
  const [editAutoRemoveGmailExtension, setEditAutoRemoveGmailExtension] = useState(true);
  const [editExcludedEmails, setEditExcludedEmails] = useState('');
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [isSkippingExcluded, setIsSkippingExcluded] = useState(false);

  // Edit contact modal state
  const [editContact, setEditContact] = useState<Contact | null>(null);
  const [contactSubject, setContactSubject] = useState('');
  const [contactBody, setContactBody] = useState('');
  const [isSavingContact, setIsSavingContact] = useState(false);

  // Active generation tracking
  const [isGeneratingEmails, setIsGeneratingEmails] = useState(false);
  const [isSkippingQueue, setIsSkippingQueue] = useState(false);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);

  const fetchActivityLogs = async () => {
    try {
      const res = await fetch('/api/logs?limit=30');
      if (res.ok) {
        const data = await res.json();
        const arr = Array.isArray(data) ? data : [];
        const filtered = arr.filter((l: any) => l.source === 'EMAIL_GENERATION' || l.source === 'EMAIL_SENDING');
        setActivityLogs(filtered);
      }
    } catch (err) {
      console.error('Failed to load activity logs', err);
      setActivityLogs([]);
    }
  };

  const fetchCampaigns = async (overrideSearch?: string) => {
    try {
      const q = overrideSearch !== undefined ? overrideSearch : campaignSearch;
      const url = q.trim() ? `/api/campaigns?search=${encodeURIComponent(q.trim())}` : '/api/campaigns';
      const response = await fetch(url);
      if (!response.ok) {
        setCampaigns([]);
        return;
      }
      const data = await response.json();
      setCampaigns(Array.isArray(data) ? data : (data?.campaigns && Array.isArray(data.campaigns) ? data.campaigns : []));
    } catch (err) {
      console.error('Failed to load campaigns list', err);
      setCampaigns([]);
    }
  };

  // Debounce campaign & email search
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchCampaigns(campaignSearch);
    }, 250);
    return () => clearTimeout(handler);
  }, [campaignSearch]);

  const fetchResumes = async () => {
    try {
      const response = await fetch('/api/resumes');
      if (!response.ok) {
        setResumes([]);
        return;
      }
      const data = await response.json();
      const list = Array.isArray(data) ? data : (data?.resumes && Array.isArray(data.resumes) ? data.resumes : []);
      setResumes(list);
      if (list.length > 0 && !newResumeId) {
        setNewResumeId(list[0].id);
      }
    } catch (err) {
      console.error('Failed to load resumes', err);
      setResumes([]);
    }
  };

  const fetchCampaignDetails = async (id: number) => {
    try {
      const response = await fetch(`/api/campaigns/${id}`);
      const data = await response.json();
      setCampaignDetails(data);
    } catch (err) {
      console.error('Failed to fetch campaign details', err);
    }
  };

  useEffect(() => {
    fetchResumes();

    // Check for shared campaign link in URL
    const urlParams = new URLSearchParams(window.location.search);
    const shareParam = urlParams.get('import_share') || urlParams.get('share');
    if (shareParam) {
      setImportShareInput(shareParam);
      setShowImportSharedModal(true);
      fetchSharedPreview(shareParam);
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Export contacts as CSV file
  const handleExportCampaignCsv = async (campaignId: number, campaignName: string) => {
    setIsExportingCsv(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/export`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to export CSV');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const cleanName = campaignName.replace(/[^a-zA-Z0-9_-]/g, '_');
      a.download = `campaign-${cleanName}-contacts.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || 'Failed to download contacts CSV');
    } finally {
      setIsExportingCsv(false);
    }
  };

  // Open Share modal & generate share token
  const openShareModal = async (camp: { id: number; name: string; contactsCount?: number }) => {
    setShareModalCampaign(camp);
    setShareToken('');
    setCopiedLink(false);
    setCopiedCode(false);
    setCopiedEmails(false);
    setIsGeneratingShare(true);

    try {
      const res = await fetch(`/api/campaigns/${camp.id}/share`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create share link');
      setShareToken(data.shareToken);
    } catch (err: any) {
      alert(err.message || 'Failed to generate share link');
    } finally {
      setIsGeneratingShare(false);
    }
  };

  // Copy all contact emails to clipboard
  const handleCopyEmails = async (campaignId: number) => {
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/export?format=json`);
      const data = await res.json();
      const emails = (data.contacts || []).map((c: any) => c.email).filter(Boolean);
      if (emails.length === 0) {
        alert('No contacts in this campaign to copy.');
        return;
      }
      await navigator.clipboard.writeText(emails.join(', '));
      setCopiedEmails(true);
      setTimeout(() => setCopiedEmails(false), 2000);
    } catch (err) {
      alert('Failed to copy emails to clipboard');
    }
  };

  // Fetch preview for shared campaign
  const fetchSharedPreview = async (inputToken?: string) => {
    const raw = (inputToken || importShareInput).trim();
    if (!raw) return;

    let clean = raw;
    if (clean.includes('import_share=')) {
      clean = clean.split('import_share=')[1].split('&')[0];
    } else if (clean.includes('share=')) {
      clean = clean.split('share=')[1].split('&')[0];
    }

    setIsLoadingSharedPreview(true);
    try {
      const res = await fetch(`/api/campaigns/share-preview/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load shared campaign preview');
      setSharedPreviewData(data);
      setNewImportCampName(`${data.campaignName} (Shared)`);
    } catch (err: any) {
      alert(err.message || 'Invalid or expired share link/code');
      setSharedPreviewData(null);
    } finally {
      setIsLoadingSharedPreview(false);
    }
  };

  // Confirm import of shared campaign
  const handleConfirmImportShared = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importShareInput.trim()) return;

    setIsImportingShared(true);
    try {
      const res = await fetch('/api/campaigns/import-shared', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shareToken: importShareInput.trim(),
          createNewCampaign: true,
          newCampaignName: newImportCampName.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to import shared contacts');

      alert(data.message || 'Campaign and contacts imported successfully!');
      setShowImportSharedModal(false);
      setImportShareInput('');
      setSharedPreviewData(null);
      await fetchCampaigns();
      if (data.campaignId) {
        setSelectedCampId(data.campaignId);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to import shared campaign');
    } finally {
      setIsImportingShared(false);
    }
  };

  useEffect(() => {
    if (selectedCampId) {
      fetchCampaignDetails(selectedCampId);
      fetchActivityLogs();
      
      const hasActiveProcess = 
        campaignDetails?.status === 'SENDING' || 
        campaignDetails?.status === 'GENERATING' ||
        campaignDetails?.contacts?.some(c => c.status === 'GENERATING') ||
        isGeneratingEmails;

      const intervalMs = hasActiveProcess ? 3000 : 8000;

      const timer = setInterval(() => {
        fetchCampaignDetails(selectedCampId);
        fetchCampaigns(campaignSearch);
        fetchActivityLogs();
      }, intervalMs);

      return () => clearInterval(timer);
    } else {
      setCampaignDetails(null);
    }
  }, [selectedCampId, campaignDetails?.status, campaignDetails?.contacts?.filter(c => c.status === 'GENERATING').length, isGeneratingEmails, campaignSearch]);

  // Filtered contacts within the active campaign
  const filteredContacts = (campaignDetails?.contacts || []).filter((contact) => {
    const query = contactSearch.trim().toLowerCase();
    const matchesSearch = !query ||
      contact.email.toLowerCase().includes(query) ||
      (contact.firstName && contact.firstName.toLowerCase().includes(query)) ||
      (contact.lastName && contact.lastName.toLowerCase().includes(query)) ||
      (`${contact.firstName || ''} ${contact.lastName || ''}`.toLowerCase().includes(query)) ||
      (contact.company && contact.company.toLowerCase().includes(query)) ||
      (contact.role && contact.role.toLowerCase().includes(query)) ||
      (contact.title && contact.title.toLowerCase().includes(query));

    const matchesStatus = contactStatusFilter === 'ALL' || contact.status === contactStatusFilter;

    return matchesSearch && matchesStatus;
  });

  // Reset pagination count when switching campaigns or searching contacts
  useEffect(() => {
    setVisibleContactsCount(50);
  }, [selectedCampId, contactSearch, contactStatusFilter]);

  // Infinite scroll observer to append next 50 contacts when user scrolls down
  useEffect(() => {
    if (!selectedCampId) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleContactsCount((prev) => prev + 50);
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    const currentSentinel = loadMoreSentinelRef.current;
    if (currentSentinel) {
      observer.observe(currentSentinel);
    }

    return () => {
      if (currentSentinel) {
        observer.unobserve(currentSentinel);
      }
    };
  }, [selectedCampId, filteredContacts.length, visibleContactsCount]);

  // Turn off generation tracking when all pending/generating items are completed
  useEffect(() => {
    if (isGeneratingEmails && campaignDetails) {
      const pendingCount = campaignDetails.contacts?.filter(c => c.status === 'PENDING').length || 0;
      const generatingCount = campaignDetails.contacts?.filter(c => c.status === 'GENERATING').length || 0;
      if (pendingCount === 0 && generatingCount === 0) {
        setIsGeneratingEmails(false);
      }
    }
  }, [campaignDetails, isGeneratingEmails]);

  useEffect(() => {
    if (campaignDetails) {
      setEditName(campaignDetails.name);
      setEditDesc(campaignDetails.description || '');
      setEditResumeId(campaignDetails.resumeId);
      setEditTemplateType('SAVED_TEMPLATE');
      setEditTemplateSubject(campaignDetails.templateSubject || '');
      setEditTemplateBody(campaignDetails.templateBody || '');
      setEditAutoSendExtension(Boolean(campaignDetails.autoSendExtension));
      setEditAutoRemoveGmailExtension(campaignDetails.autoRemoveGmailExtension !== false);
      setEditExcludedEmails(campaignDetails.excludedEmails || '');
    }
  }, [campaignDetails?.id]);

  const handleToggleAutoSendExtension = async (campaignId: number, currentVal: boolean, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newVal = !currentVal;

    // Optimistic UI updates
    setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, autoSendExtension: newVal } : c));
    if (campaignDetails?.id === campaignId) {
      setCampaignDetails(prev => prev ? { ...prev, autoSendExtension: newVal } : null);
      setEditAutoSendExtension(newVal);
    }

    try {
      const response = await fetch(`/api/campaigns/${campaignId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoSendExtension: newVal }),
      });
      if (!response.ok) throw new Error('Failed to toggle auto-send');
    } catch (err: any) {
      // Rollback
      setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, autoSendExtension: currentVal } : c));
      if (campaignDetails?.id === campaignId) {
        setCampaignDetails(prev => prev ? { ...prev, autoSendExtension: currentVal } : null);
        setEditAutoSendExtension(currentVal);
      }
      alert('Failed to update Auto-Send toggle settings.');
    }
  };

  const handleToggleAutoRemoveGmailExtension = async (campaignId: number, currentVal: boolean, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newVal = !currentVal;

    // Optimistic UI updates
    setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, autoRemoveGmailExtension: newVal } : c));
    if (campaignDetails?.id === campaignId) {
      setCampaignDetails(prev => prev ? { ...prev, autoRemoveGmailExtension: newVal } : null);
      setEditAutoRemoveGmailExtension(newVal);
    }

    try {
      const response = await fetch(`/api/campaigns/${campaignId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoRemoveGmailExtension: newVal }),
      });
      if (!response.ok) throw new Error('Failed to toggle auto-remove @gmail setting');
    } catch (err: any) {
      // Rollback
      setCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, autoRemoveGmailExtension: currentVal } : c));
      if (campaignDetails?.id === campaignId) {
        setCampaignDetails(prev => prev ? { ...prev, autoRemoveGmailExtension: currentVal } : null);
        setEditAutoRemoveGmailExtension(currentVal);
      }
      alert('Failed to update Auto-Remove @gmail toggle.');
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newName,
          description: newDesc,
          resumeId: newResumeId,
          templateType: newTemplateType,
          templateSubject: newTemplateSubject,
          templateBody: newTemplateBody,
          autoSendExtension: newAutoSendExtension,
          autoRemoveGmailExtension: newAutoRemoveGmailExtension,
          excludedEmails: newExcludedEmails,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to create campaign');

      setNewName('');
      setNewDesc('');
      setNewExcludedEmails('');
      setNewAutoSendExtension(false);
      setNewAutoRemoveGmailExtension(true);
      setShowCreateForm(false);
      fetchCampaigns();
    } catch (err) {
      alert(err || 'Failed to create campaign');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateCampaignSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampId || !editName.trim()) return;

    setIsUpdatingSettings(true);
    try {
      const response = await fetch(`/api/campaigns/${selectedCampId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          description: editDesc,
          resumeId: editResumeId,
          templateType: editTemplateType,
          templateSubject: editTemplateSubject,
          templateBody: editTemplateBody,
          autoSendExtension: editAutoSendExtension,
          autoRemoveGmailExtension: editAutoRemoveGmailExtension,
          excludedEmails: editExcludedEmails,
        }),
      });

      if (!response.ok) throw new Error('Failed to update campaign settings');
      setShowSettingsEdit(false);
      fetchCampaignDetails(selectedCampId);
      fetchCampaigns();
    } catch (err: any) {
      alert(err.message || 'Failed to update campaign settings');
    } finally {
      setIsUpdatingSettings(false);
    }
  };

  const handleSkipExcluded = async () => {
    if (!selectedCampId) return;
    setIsSkippingExcluded(true);
    try {
      const response = await fetch(`/api/campaigns/${selectedCampId}/skip-excluded`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to skip excluded contacts');
      }
      alert(data.message || `Marked ${data.skippedCount || 0} contact(s) as SKIPPED.`);
      await fetchCampaignDetails(selectedCampId);
      await fetchCampaigns();
    } catch (err: any) {
      alert(err.message || 'Failed to scan excluded contacts');
    } finally {
      setIsSkippingExcluded(false);
    }
  };

  const handleDeleteCampaign = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete campaign "${name}"? This deletes all associated contacts.`)) return;

    try {
      await fetch(`/api/campaigns/${id}`, { method: 'DELETE' });
      fetchCampaigns();
    } catch (err) {
      console.error(err);
    }
  };

  const triggerAction = async (action: 'start' | 'pause' | 'cancel' | 'retry' | 'generate') => {
    if (!selectedCampId) return;

    const prevCampaignDetails = campaignDetails;
    const prevCampaigns = campaigns;

    // Instant optimistic UI updates
    if (action === 'start') {
      setCampaignDetails(prev => prev ? { ...prev, status: 'SENDING' } : null);
      setCampaigns(prev => prev.map(c => c.id === selectedCampId ? { ...c, status: 'SENDING' } : c));
    } else if (action === 'pause') {
      setCampaignDetails(prev => prev ? { ...prev, status: 'PAUSED' } : null);
      setCampaigns(prev => prev.map(c => c.id === selectedCampId ? { ...c, status: 'PAUSED' } : c));
    } else if (action === 'cancel') {
      setCampaignDetails(prev => prev ? { ...prev, status: 'DRAFT' } : null);
      setCampaigns(prev => prev.map(c => c.id === selectedCampId ? { ...c, status: 'DRAFT' } : c));
    } else if (action === 'generate') {
      setIsGeneratingEmails(true);
      setCampaignDetails(prev => prev ? {
        ...prev,
        status: 'GENERATING',
        contacts: prev.contacts?.map(c => (c.status === 'PENDING' || c.status === 'FAILED') ? { ...c, status: 'GENERATING' } : c)
      } : null);
      setCampaigns(prev => prev.map(c => c.id === selectedCampId ? { ...c, status: 'GENERATING' } : c));
    } else if (action === 'retry') {
      setCampaignDetails(prev => prev ? {
        ...prev,
        status: 'SENDING',
        contacts: prev.contacts?.map(c => c.status === 'FAILED' ? { ...c, status: 'READY_TO_SEND' } : c)
      } : null);
      setCampaigns(prev => prev.map(c => c.id === selectedCampId ? { ...c, status: 'SENDING' } : c));
    }

    try {
      const response = await fetch(`/api/campaigns/${selectedCampId}/${action}`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `Failed to run ${action}`);
      
      fetchCampaignDetails(selectedCampId);
      fetchCampaigns();
    } catch (err: any) {
      // Rollback on failure
      setCampaignDetails(prevCampaignDetails);
      setCampaigns(prevCampaigns);
      if (action === 'generate') {
        setIsGeneratingEmails(false);
      }
      alert(err.message || 'Operation failed.');
    }
  };

  const handleSkipQueue = async () => {
    if (!selectedCampId) return;
    setIsSkippingQueue(true);
    try {
      const response = await fetch(`/api/campaigns/${selectedCampId}/skip-queue`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to skip queue for next email');
      }
      fetchCampaignDetails(selectedCampId);
      fetchCampaigns();
      fetchActivityLogs();
    } catch (err: any) {
      alert(err.message || 'Failed to skip queue for next email');
    } finally {
      setIsSkippingQueue(false);
    }
  };

  const handleDeleteContact = async (contactId: number) => {
    if (!confirm('Remove this contact from the campaign?')) return;
    const prevCampaignDetails = campaignDetails;

    // Instant local removal
    setCampaignDetails(prev => prev ? {
      ...prev,
      contacts: prev.contacts?.filter(c => c.id !== contactId)
    } : null);

    try {
      await fetch(`/api/contacts/${contactId}`, { method: 'DELETE' });
      if (selectedCampId) {
        fetchCampaignDetails(selectedCampId);
        fetchCampaigns();
      }
    } catch (err) {
      setCampaignDetails(prevCampaignDetails);
      console.error(err);
    }
  };

  // Open Edit contact dialog
  const openContactEditor = (contact: Contact) => {
    setEditContact(contact);
    setContactSubject(contact.emailSubject || '');
    setContactBody(contact.emailBody || '');
  };

  // Save reviewed details
  const saveContactEdits = async () => {
    if (!editContact) return;
    setIsSavingContact(true);

    try {
      const response = await fetch(`/api/contacts/${editContact.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailSubject: contactSubject,
          emailBody: contactBody,
          status: 'READY_TO_SEND' // Auto set to ready when edited
        }),
      });

      if (!response.ok) throw new Error('Failed to update contact');

      setEditContact(null);
      if (selectedCampId) fetchCampaignDetails(selectedCampId);
    } catch (err) {
      alert(err || 'Failed to save updates');
    } finally {
      setIsSavingContact(false);
    }
  };

  const handleRegenerateContactAI = async () => {
    if (!editContact) return;
    setIsSavingContact(true);

    try {
      const response = await fetch(`/api/contacts/${editContact.id}/regenerate`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to regenerate email');

      setContactSubject(data.emailSubject || '');
      setContactBody(data.emailBody || '');
      if (selectedCampId) fetchCampaignDetails(selectedCampId);
    } catch (err: any) {
      alert(err.message || 'Failed to regenerate email');
    } finally {
      setIsSavingContact(false);
    }
  };

  const handleRegenerateContactDirect = async (contactId: number) => {
    try {
      const response = await fetch(`/api/contacts/${contactId}/regenerate`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to regenerate email');
      
      if (selectedCampId) {
        fetchCampaignDetails(selectedCampId);
        fetchCampaigns();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to regenerate email');
    }
  };

  const handleClearEmails = async () => {
    if (!selectedCampId) return;
    if (!confirm('Are you sure you want to delete all generated email drafts for this campaign? Already sent emails will not be affected.')) return;

    const prevCampaignDetails = campaignDetails;

    // Instant optimistic update
    setCampaignDetails(prev => prev ? {
      ...prev,
      contacts: prev.contacts?.map(c => c.status !== 'SENT' ? { ...c, emailSubject: null, emailBody: null, status: 'PENDING' } : c)
    } : null);

    try {
      const response = await fetch(`/api/campaigns/${selectedCampId}/clear-emails`, {
        method: 'POST',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to clear emails');
      
      fetchCampaignDetails(selectedCampId);
      fetchCampaigns();
    } catch (err: any) {
      setCampaignDetails(prevCampaignDetails);
      alert(err.message || 'Operation failed.');
    }
  };

  const handleDeleteFailedContacts = async () => {
    if (!selectedCampId) return;
    const failedCount = campaignDetails?.contacts?.filter(c => c.status === 'FAILED' || c.status === 'SKIPPED').length || 0;
    if (failedCount === 0) {
      alert('No failed or skipped contacts to delete.');
      return;
    }
    if (!confirm(`Are you sure you want to delete ${failedCount} failed/skipped contact email(s) from this campaign?`)) return;

    const prevCampaignDetails = campaignDetails;
    const prevCampaigns = campaigns;

    // Instant optimistic removal from UI
    setCampaignDetails(prev => prev ? {
      ...prev,
      contacts: prev.contacts?.filter(c => c.status !== 'FAILED' && c.status !== 'SKIPPED')
    } : null);
    setCampaigns(prev => prev.map(c => c.id === selectedCampId ? {
      ...c,
      metrics: c.metrics ? {
        ...c.metrics,
        total: Math.max(0, c.metrics.total - failedCount),
        failed: 0,
        skipped: 0,
      } : undefined
    } : c));

    try {
      const response = await fetch(`/api/campaigns/${selectedCampId}/failed-contacts`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to delete failed/skipped contacts');
      
      fetchCampaignDetails(selectedCampId);
      fetchCampaigns();
    } catch (err: any) {
      setCampaignDetails(prevCampaignDetails);
      setCampaigns(prevCampaigns);
      alert(err.message || 'Operation failed.');
    }
  };

  const isGmailEmail = (email?: string | null): boolean => {
    if (!email) return false;
    const lower = email.toLowerCase().trim();
    return lower.endsWith('@gmail.com') || lower.endsWith('@googlemail.com');
  };

  const [isDeletingGmail, setIsDeletingGmail] = useState(false);
  const [showGmailModal, setShowGmailModal] = useState(false);
  const [gmailSearchTerm, setGmailSearchTerm] = useState('');
  const [selectedGmailIds, setSelectedGmailIds] = useState<number[]>([]);
  const [copiedGmailList, setCopiedGmailList] = useState(false);

  const handleOpenGmailModal = () => {
    if (!campaignDetails) return;
    const gmailContacts = (campaignDetails.contacts || []).filter(
      c => isGmailEmail(c.email) && c.status !== 'SENT'
    );
    if (gmailContacts.length === 0) {
      alert('No un-sent @gmail.com contacts found in this campaign.');
      return;
    }
    setSelectedGmailIds(gmailContacts.map(c => c.id));
    setGmailSearchTerm('');
    setCopiedGmailList(false);
    setShowGmailModal(true);
  };

  const handleCopyGmailEmails = async () => {
    if (!campaignDetails) return;
    const gmailContacts = (campaignDetails.contacts || []).filter(
      c => isGmailEmail(c.email) && c.status !== 'SENT'
    );
    const emails = gmailContacts.map(c => c.email).filter(Boolean);
    if (emails.length === 0) return;

    try {
      await navigator.clipboard.writeText(emails.join(', '));
      setCopiedGmailList(true);
      setTimeout(() => setCopiedGmailList(false), 2000);
    } catch {
      alert('Failed to copy emails to clipboard');
    }
  };

  const handleConfirmRemoveGmail = async () => {
    if (!selectedCampId || !campaignDetails || selectedGmailIds.length === 0) return;

    const idsToRemove = new Set(selectedGmailIds);
    const toRemoveContacts = (campaignDetails.contacts || []).filter(c => idsToRemove.has(c.id));
    const totalToRemove = toRemoveContacts.length;
    const readyToRemove = toRemoveContacts.filter(c => c.status === 'READY_TO_SEND').length;
    const pendingToRemove = toRemoveContacts.filter(c => c.status === 'PENDING').length;

    setIsDeletingGmail(true);
    const prevCampaignDetails = campaignDetails;
    const prevCampaigns = campaigns;

    // Instant optimistic removal from UI
    setCampaignDetails(prev => prev ? {
      ...prev,
      contacts: prev.contacts?.filter(c => !idsToRemove.has(c.id))
    } : null);

    setCampaigns(prev => prev.map(c => c.id === selectedCampId ? {
      ...c,
      metrics: c.metrics ? {
        ...c.metrics,
        total: Math.max(0, c.metrics.total - totalToRemove),
        ready: Math.max(0, c.metrics.ready - readyToRemove),
        pending: Math.max(0, c.metrics.pending - pendingToRemove),
      } : undefined
    } : c));

    try {
      const response = await fetch(`/api/campaigns/${selectedCampId}/gmail-contacts`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactIds: selectedGmailIds }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to remove @gmail.com contacts');

      alert(data.message || `Successfully removed ${totalToRemove} @gmail.com contact(s).`);
      setShowGmailModal(false);
      fetchCampaignDetails(selectedCampId);
      fetchCampaigns();
    } catch (err: any) {
      setCampaignDetails(prevCampaignDetails);
      setCampaigns(prevCampaigns);
      alert(err.message || 'Operation failed.');
    } finally {
      setIsDeletingGmail(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {!selectedCampId ? (
        // CAMPAIGNS LIST VIEW
        <>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-xl font-bold text-zinc-100 tracking-tight">Campaigns</h2>
              <p className="text-xs text-zinc-400 mt-1">Manage and track your job outreach campaigns.</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowImportSharedModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/15 font-bold rounded-xl text-xs text-zinc-200 transition-all cursor-pointer shadow-2xs"
                title="Import campaign contacts shared by another user via link or code"
              >
                <Share2 className="w-3.5 h-3.5 text-indigo-300" />
                Import Shared
              </button>
              <button
                onClick={() => setShowCreateForm(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 hover:bg-violet-500 text-white border border-violet-500 shadow-lg shadow-violet-600/25 font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                Create Campaign
              </button>
            </div>
          </div>

          {/* Campaign & Email ID Search Bar */}
          <div className="glass-surface border border-white/10 rounded-2xl p-3 shadow-xs flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={campaignSearch}
                onChange={(e) => setCampaignSearch(e.target.value)}
                placeholder="Search campaigns by name, or find an email ID (e.g. recruiter@company.com)..."
                className="w-full pl-10 pr-9 py-2 rounded-xl border border-white/10 bg-zinc-950/75 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
              />
              {campaignSearch && (
                <button
                  type="button"
                  onClick={() => setCampaignSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 text-zinc-500 hover:text-zinc-200 rounded-full cursor-pointer"
                  title="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {campaignSearch.trim() && (
              <div className="text-[11px] font-mono text-zinc-400 flex items-center gap-1.5 self-start sm:self-center px-1 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/150"></span>
                <span>{campaigns.length} campaign{campaigns.length === 1 ? '' : 's'} matched</span>
              </div>
            )}
          </div>

          {/* New Campaign Creation Modal */}
          {showCreateForm && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
              <form 
                onSubmit={handleCreateCampaign}
                className="w-full max-w-md glass-surface-strong rounded-3xl border border-white/15 text-zinc-100 p-6 space-y-4 shadow-xl text-zinc-100"
              >
                <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">New Outreach Campaign</h3>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Name *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. July Product Startups"
                    className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Description</label>
                  <textarea
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Brief description of targeted positions or locations..."
                    rows={3}
                    className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Select Resume PDF *</label>
                  {resumes.length === 0 ? (
                    <div className="text-[10px] text-amber-200 bg-amber-500/15 p-2 rounded-xl border border-amber-500/30">
                      No resumes uploaded. Please upload a PDF resume in settings or resumes tab first.
                    </div>
                  ) : (
                    <>
                      <select
                        value={newResumeId || ''}
                        onChange={(e) => setNewResumeId(Number(e.target.value))}
                        className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                      >
                        {resumes.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}{r.description ? ` — ${r.description}` : ''}</option>
                        ))}
                      </select>
                    </>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Outreach Template Mode</label>
                  <select
                    value={newTemplateType}
                    onChange={(e) => setNewTemplateType(e.target.value as any)}
                    className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                  >
                    <option value="SAVED_TEMPLATE">Custom Template</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-3 bg-zinc-950/75 border border-white/10 rounded-xl">
                  <div>
                    <div className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      Auto-Send Extension Leads
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      Automatically generate email & send via Gmail when leads added by extension.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewAutoSendExtension(!newAutoSendExtension)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      newAutoSendExtension ? 'bg-emerald-600' : 'bg-zinc-900/80/[0.14]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        newAutoSendExtension ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-3 p-3.5 bg-zinc-950/75 border border-white/10 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                      Custom Email Template
                    </span>
                    <span className="text-[9.5px] text-zinc-500 font-mono">Variables: {"{firstName}"}, {"{company}"}, {"{role}"}, {"{name}"}</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Subject Template</label>
                    <input
                      type="text"
                      value={newTemplateSubject}
                      onChange={(e) => setNewTemplateSubject(e.target.value)}
                      placeholder="Opportunities at {company} - {role}"
                      className="rounded-xl border border-white/15 bg-zinc-900/80 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-violet-500 transition-colors"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Body Template</label>
                    <textarea
                      placeholder="Hi {firstName}, ..."
                      value={newTemplateBody}
                      onChange={(e) => setNewTemplateBody(e.target.value)}
                      rows={5}
                      className="rounded-xl border border-white/15 bg-zinc-900/80 p-3 text-xs text-zinc-100 focus:outline-none focus:border-violet-500 font-mono transition-colors"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 bg-zinc-950/75 border border-white/10 rounded-xl">
                  <div>
                    <div className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-rose-300" />
                      Auto-Remove @gmail from Extension
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5">
                      Automatically drop personal @gmail.com addresses when leads are synced from extension
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewAutoRemoveGmailExtension(!newAutoRemoveGmailExtension)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      newAutoRemoveGmailExtension ? 'bg-rose-600' : 'bg-zinc-900/80/[0.14]'
                    }`}
                    title={newAutoRemoveGmailExtension ? 'Auto-Remove @gmail ON' : 'Auto-Remove @gmail OFF'}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        newAutoRemoveGmailExtension ? 'translate-x-4' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-col gap-1.5 p-3 bg-zinc-950/75 border border-white/10 rounded-xl">
                  <label className="text-[10px] text-zinc-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <Ban className="w-3.5 h-3.5 text-rose-300" />
                    Excluded Domains & Emails (Do Not Contact)
                  </label>
                  <textarea
                    value={newExcludedEmails}
                    onChange={(e) => setNewExcludedEmails(e.target.value)}
                    placeholder="e.g. @competitor.com, .corp.example.com, .edu, hr@company.com, noreply@domain.com"
                    rows={2}
                    className="rounded-xl border border-white/15 bg-zinc-900/80 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-violet-500 font-mono transition-colors"
                  />
                  <span className="text-[9.5px] text-zinc-400">
                    Domain suffixes (like <code className="text-zinc-200 font-bold">@competitor.com</code> or <code className="text-zinc-200 font-bold">.corp.example.com</code>) or exact emails to block. The engine will never send to them.
                  </span>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="px-4 py-2 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] text-zinc-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || resumes.length === 0}
                    className="px-5 py-2 bg-violet-600 hover:bg-violet-500 text-white border border-violet-500 shadow-lg shadow-violet-600/25 font-bold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-40"
                  >
                    {isSubmitting ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Campaigns Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {campaigns.length === 0 ? (
              <div className="col-span-2 border border-dashed border-white/15 rounded-2xl p-12 text-center text-zinc-400 text-xs bg-zinc-900/80 space-y-2">
                {campaignSearch.trim() ? (
                  <>
                    <Mail className="w-8 h-8 text-zinc-400 mx-auto" />
                    <p className="font-bold text-zinc-200">No campaigns or email IDs match "{campaignSearch}"</p>
                    <p className="text-[11px] text-zinc-500">Try searching for a different email address or campaign name.</p>
                    <button
                      type="button"
                      onClick={() => setCampaignSearch('')}
                      className="mt-2 px-3.5 py-1.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] text-zinc-300 font-bold rounded-xl text-[10px] transition-colors cursor-pointer"
                    >
                      Clear Search
                    </button>
                  </>
                ) : (
                  <span>No outreach campaigns created yet. Click "Create Campaign" to get started.</span>
                )}
              </div>
            ) : (
              campaigns.map((camp) => (
                <div 
                  key={camp.id} 
                  className="glass-surface border border-white/10 hover:border-violet-500/35 rounded-2xl p-6 transition-all duration-200 flex flex-col justify-between shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-zinc-100 text-sm tracking-tight">{camp.name}</h3>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold border uppercase ${
                        camp.status === 'SENDING' 
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200' 
                          : camp.status === 'COMPLETED'
                          ? 'bg-zinc-900/80/[0.06] border-white/15 text-zinc-200'
                          : camp.status === 'PAUSED'
                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
                          : 'bg-zinc-900/80/[0.06] border-white/10 text-zinc-300'
                      }`}>
                        {camp.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{camp.description || 'No description provided.'}</p>
                  </div>

                  {/* Matching Email IDs chip list if searched */}
                  {camp.matchingContacts && camp.matchingContacts.length > 0 && (
                    <div className="mt-3 p-2.5 bg-indigo-500/150/15 border border-indigo-500/20 rounded-xl space-y-1.5">
                      <div className="text-[10px] font-bold text-indigo-200 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-indigo-300" />
                          <span>Matching email in this campaign:</span>
                        </span>
                        <span className="text-[9px] text-indigo-400 font-mono">
                          {camp.matchingContacts.length} found
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {camp.matchingContacts.map((mc: any) => (
                          <button
                            key={mc.id}
                            type="button"
                            onClick={() => {
                              setContactSearch(mc.email);
                              setSelectedCampId(camp.id);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-zinc-950/75 hover:bg-violet-600 hover:text-white border border-violet-500/30 hover:border-violet-500 rounded-lg text-[10px] font-medium text-zinc-200 transition-all cursor-pointer shadow-2xs group"
                            title={`Open campaign and view contact: ${mc.email}`}
                          >
                            <span className="font-mono">{mc.email}</span>
                            <span className={`text-[8px] font-bold px-1.5 py-0.2 rounded uppercase ${
                              mc.status === 'SENT' ? 'bg-emerald-500/150/20 text-emerald-200 group-hover:bg-emerald-800 group-hover:text-emerald-100' :
                              mc.status === 'READY_TO_SEND' ? 'bg-zinc-900/80/[0.06] text-zinc-200 group-hover:bg-zinc-800 group-hover:text-zinc-100' :
                              mc.status === 'FAILED' ? 'bg-rose-500/100/20 text-rose-200 group-hover:bg-rose-800 group-hover:text-rose-100' :
                              'bg-zinc-900/80/[0.06] text-zinc-300 group-hover:bg-zinc-800 group-hover:text-zinc-100'
                            }`}>
                              {mc.status}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Auto-Send Extension Lead Toggle */}
                  <div className="mt-3 pt-3 border-t border-white/[0.07] flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-300">
                      <Zap className={`w-3.5 h-3.5 ${camp.autoSendExtension ? 'text-amber-500 fill-amber-500' : 'text-zinc-500'}`} />
                      <span>Auto-Send Extension Leads</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleToggleAutoSendExtension(camp.id, Boolean(camp.autoSendExtension), e)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        camp.autoSendExtension ? 'bg-emerald-600' : 'bg-zinc-900/80/[0.14]'
                      }`}
                      title={camp.autoSendExtension ? 'Auto-Send ON: Extension leads auto-generate & send mail' : 'Auto-Send OFF: Extension leads added as pending'}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          camp.autoSendExtension ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Auto-Remove @gmail Extension Lead Toggle */}
                  <div className="mt-2 pt-2 border-t border-white/[0.07] flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-zinc-300">
                      <Mail className={`w-3.5 h-3.5 ${camp.autoRemoveGmailExtension !== false ? 'text-rose-400' : 'text-zinc-500'}`} />
                      <span>Auto-Remove @gmail from Extension</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleToggleAutoRemoveGmailExtension(camp.id, camp.autoRemoveGmailExtension !== false, e)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        camp.autoRemoveGmailExtension !== false ? 'bg-rose-600' : 'bg-zinc-900/80/[0.14]'
                      }`}
                      title={camp.autoRemoveGmailExtension !== false ? 'Auto-Remove ON: @gmail.com leads from extension are automatically dropped' : 'Auto-Remove OFF: @gmail.com leads from extension are kept'}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          camp.autoRemoveGmailExtension !== false ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/[0.07] flex justify-between items-center">
                    <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                      Contacts: <span className="text-zinc-100 font-bold">{camp.metrics?.total || 0}</span> | Sent: <span className="text-zinc-100 font-bold">{camp.metrics?.sent || 0}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          if (campaignSearch.trim()) {
                            setContactSearch(campaignSearch.trim());
                          }
                          setSelectedCampId(camp.id);
                        }}
                        className="px-3 py-1.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 rounded-xl text-[10px] font-bold text-zinc-200 transition-colors cursor-pointer"
                      >
                        Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportCampaignCsv(camp.id, camp.name)}
                        className="p-1.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-300 hover:text-white rounded-xl transition-colors cursor-pointer"
                        title="Export Contacts as CSV"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openShareModal({ id: camp.id, name: camp.name, contactsCount: camp.metrics?.total || 0 })}
                        className="p-1.5 bg-zinc-900/80/[0.06] hover:bg-indigo-500/15 border border-white/10 hover:border-indigo-500/30 text-zinc-300 hover:text-indigo-300 rounded-xl transition-colors cursor-pointer"
                        title="Share Campaign Contacts"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteCampaign(camp.id, camp.name)}
                        className="p-1.5 bg-zinc-900/80/[0.06] hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 text-zinc-400 hover:text-rose-300 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      ) : (
        // CAMPAIGN DETAILS VIEW
        <>
          {campaignDetails ? (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <button 
                    onClick={() => {
                      setSelectedCampId(null);
                      setShowSettingsEdit(false);
                      setContactSearch('');
                      setContactStatusFilter('ALL');
                    }}
                    className="p-2 bg-violet-600 hover:bg-violet-500 text-white border border-violet-500 shadow-lg shadow-violet-600/25 rounded-xl transition-all flex-shrink-0 cursor-pointer shadow-xs"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <h2 className="text-xl font-black text-zinc-100 tracking-tight truncate">{campaignDetails.name}</h2>
                    <span className="text-[11px] text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                      <span>Resume: <strong className="text-zinc-200 font-bold">{campaignDetails.resume?.name || 'None'}</strong></span>
                      <span className="hidden sm:inline">•</span>
                      <span>Mode: <strong className="text-zinc-200 font-bold">Custom Template</strong></span>
                      <span className="hidden sm:inline">•</span>
                      <span className="inline-flex items-center gap-1">
                        <Zap className={`w-3.5 h-3.5 ${campaignDetails.autoSendExtension ? 'text-amber-500 fill-amber-500' : 'text-zinc-500'}`} />
                        <span>Auto-Send Extension: <strong className={campaignDetails.autoSendExtension ? 'text-emerald-300 font-bold' : 'text-zinc-300'}>{campaignDetails.autoSendExtension ? 'ON' : 'OFF'}</strong></span>
                      </span>
                      <span className="hidden sm:inline">•</span>
                      <span className="inline-flex items-center gap-1">
                        <Mail className={`w-3.5 h-3.5 ${campaignDetails.autoRemoveGmailExtension !== false ? 'text-rose-400' : 'text-zinc-500'}`} />
                        <span>Auto-Remove @gmail: <strong className={campaignDetails.autoRemoveGmailExtension !== false ? 'text-rose-300 font-bold' : 'text-zinc-300'}>{campaignDetails.autoRemoveGmailExtension !== false ? 'ON' : 'OFF'}</strong></span>
                      </span>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Edit Settings Toggle */}
                  <button
                    onClick={() => setShowSettingsEdit(!showSettingsEdit)}
                    className={`flex items-center gap-1.5 px-3.5 py-2 border rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs ${
                      showSettingsEdit 
                        ? 'bg-zinc-900 border-violet-500/40 text-white'
                        : 'bg-zinc-900/80 border-violet-500/40 text-zinc-100 hover:bg-zinc-900 hover:text-white'
                    }`}
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Configure Mode
                  </button>

                  {/* Campaign controls */}
                  {campaignDetails.status !== 'SENDING' ? (
                    <button
                      onClick={() => triggerAction('start')}
                      className="flex items-center gap-1.5 px-3 py-2 bg-violet-600 hover:bg-violet-500 text-white border border-violet-500 shadow-lg shadow-violet-600/25 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-all cursor-pointer shadow-xs"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Start Send
                    </button>
                  ) : (
                    <button
                      onClick={() => triggerAction('pause')}
                      className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/15 border border-amber-500/30 text-amber-200 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </button>
                  )}

                  {/* Skip Queue Button for next email (one-time skip) */}
                  <button
                    onClick={handleSkipQueue}
                    disabled={isSkippingQueue || (campaignDetails.contacts?.filter(c => c.status === 'READY_TO_SEND' || c.status === 'FAILED').length || 0) === 0}
                    className="flex items-center gap-1.5 px-3 py-2 bg-indigo-500/15 hover:bg-indigo-500/150/20 border border-indigo-500/30 text-indigo-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-all cursor-pointer shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                    title="Skip queue delay for the next email only (single use). Normal delays resume for following emails."
                  >
                    <FastForward className="w-3.5 h-3.5 text-indigo-300" />
                    <span>{isSkippingQueue ? 'Skipping...' : 'Skip Queue (Next Email)'}</span>
                  </button>

                  <button
                    onClick={() => triggerAction('generate')}
                    className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-200 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Cpu className="w-3.5 h-3.5 text-zinc-300" />
                    Generate Emails
                  </button>

                  <button
                    onClick={() => triggerAction('retry')}
                    className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-200 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                    title="Retry failures"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-zinc-300" />
                    Retry Fail
                  </button>

                  <button
                    onClick={() => triggerAction('cancel')}
                    className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900/80/[0.06] hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 text-rose-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                    title="Reset to draft"
                  >
                    Reset
                  </button>

                  <button
                    onClick={handleClearEmails}
                    disabled={campaignDetails.status === 'SENDING'}
                    className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900/80/[0.06] hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 text-zinc-300 hover:text-rose-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors disabled:opacity-40 cursor-pointer"
                    title="Wipe generated email subjects and bodies back to pending"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                    Clear Drafts
                  </button>

                  <button
                    onClick={handleDeleteFailedContacts}
                    disabled={campaignDetails.status === 'SENDING' || (campaignDetails.contacts?.filter(c => c.status === 'FAILED' || c.status === 'SKIPPED').length || 0) === 0}
                    className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/100/20 border border-rose-500/30 text-rose-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                    title="Delete all failed or skipped mail email ids from this campaign"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                    Delete Failed / Skipped ({campaignDetails.contacts?.filter(c => c.status === 'FAILED' || c.status === 'SKIPPED').length || 0})
                  </button>

                  {/* Remove @gmail.com Contacts Button */}
                  {(() => {
                    const gmailCount = (campaignDetails.contacts || []).filter(
                      c => isGmailEmail(c.email) && c.status !== 'SENT'
                    ).length;
                    const readyGmailCount = (campaignDetails.contacts || []).filter(
                      c => isGmailEmail(c.email) && c.status === 'READY_TO_SEND'
                    ).length;

                    return (
                      <button
                        onClick={handleOpenGmailModal}
                        disabled={campaignDetails.status === 'SENDING' || gmailCount === 0 || isDeletingGmail}
                        className="flex items-center gap-1.5 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/100/20 border border-rose-500/30 text-rose-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                        title={gmailCount > 0 ? `Review & remove ${gmailCount} @gmail.com contacts (including ${readyGmailCount} Ready)` : 'No @gmail.com contacts to remove'}
                      >
                        <UserMinus className="w-3.5 h-3.5 text-rose-300" />
                        <span>
                          {isDeletingGmail ? 'Removing...' : `Remove @gmail.com (${gmailCount})`}
                        </span>
                      </button>
                    );
                  })()}

                  {/* Toggle: Auto-Remove @gmail from extension */}
                  <button
                    type="button"
                    onClick={() => handleToggleAutoRemoveGmailExtension(campaignDetails.id, campaignDetails.autoRemoveGmailExtension !== false)}
                    className={`flex items-center gap-1.5 px-3 py-2 border rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs ${
                      campaignDetails.autoRemoveGmailExtension !== false
                        ? 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/100/20'
                        : 'bg-zinc-900/80/[0.06] border-white/10 text-zinc-300 hover:bg-zinc-900/80/[0.12]'
                    }`}
                    title={campaignDetails.autoRemoveGmailExtension !== false ? 'Auto-Remove @gmail ON: Personal @gmail.com leads from Chrome extension are automatically dropped' : 'Auto-Remove @gmail OFF: Personal @gmail.com leads from Chrome extension will be added'}
                  >
                    <Mail className="w-3.5 h-3.5 text-rose-300" />
                    <span>Auto-Remove @gmail: <strong>{campaignDetails.autoRemoveGmailExtension !== false ? 'ON' : 'OFF'}</strong></span>
                  </button>

                  {/* Export Contacts CSV */}
                  <button
                    onClick={() => handleExportCampaignCsv(campaignDetails.id, campaignDetails.name)}
                    disabled={isExportingCsv}
                    className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-200 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                    title="Export contacts as CSV file"
                  >
                    <Download className="w-3.5 h-3.5 text-zinc-300" />
                    Export CSV
                  </button>

                  {/* Share Contacts */}
                  <button
                    onClick={() => openShareModal({ id: campaignDetails.id, name: campaignDetails.name, contactsCount: campaignDetails.contacts?.length || 0 })}
                    className="flex items-center gap-1.5 px-3 py-2 bg-indigo-500/15 hover:bg-indigo-500/150/20 border border-indigo-500/30 text-indigo-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                    title="Share campaign contacts with others via link or code"
                  >
                    <Share2 className="w-3.5 h-3.5 text-indigo-300" />
                    Share Contacts
                  </button>
                </div>
              </div>

              {/* Do-Not-Contact / Excluded Domains & Emails Summary Card */}
              <div className="glass-surface border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="p-2 bg-rose-500/10 text-rose-300 rounded-xl border border-rose-500/20 shrink-0">
                    <Ban className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-zinc-100 flex items-center gap-2">
                      <span>Excluded Domains & Emails (Do Not Contact)</span>
                      {campaignDetails.excludedEmails ? (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-rose-500/10 text-rose-300 border border-rose-500/30">
                          {campaignDetails.excludedEmails.split(/[\n,;]+/).filter(Boolean).length} rule(s) configured
                        </span>
                      ) : (
                        <span className="text-[10px] text-zinc-500 font-normal">None configured yet</span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-zinc-400 mt-0.5 leading-snug">
                      Domain suffixes (e.g. <code className="font-mono text-zinc-200 bg-zinc-900/80/[0.06] px-1 py-0.5 rounded">@competitor.com</code>, <code className="font-mono text-zinc-200 bg-zinc-900/80/[0.06] px-1 py-0.5 rounded">.corp.example.com</code>) or specific emails will never be contacted and are automatically skipped.
                    </p>
                    {campaignDetails.excludedEmails && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {campaignDetails.excludedEmails.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean).slice(0, 5).map((pat, idx) => (
                          <span key={idx} className="inline-flex items-center text-[9px] font-mono bg-zinc-900/80/[0.06] text-zinc-300 px-2 py-0.5 rounded border border-white/10">
                            {pat}
                          </span>
                        ))}
                        {campaignDetails.excludedEmails.split(/[\n,;]+/).filter(Boolean).length > 5 && (
                          <span className="text-[9px] text-zinc-500 self-center">
                            +{campaignDetails.excludedEmails.split(/[\n,;]+/).filter(Boolean).length - 5} more
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => setShowSettingsEdit(true)}
                    className="px-3 py-1.5 bg-zinc-950/75 hover:bg-zinc-900/80/[0.08] border border-white/10 text-zinc-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    {campaignDetails.excludedEmails ? 'Edit Exclusions' : '+ Add Exclusion'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSkipExcluded}
                    disabled={isSkippingExcluded || !campaignDetails.excludedEmails}
                    className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/100/20 border border-rose-500/30 text-rose-300 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                    title="Scan this campaign now and mark matching un-sent leads as SKIPPED"
                  >
                    {isSkippingExcluded ? 'Scanning...' : 'Apply & Skip Leads'}
                  </button>
                </div>
              </div>

              {/* Edit Settings Panel Block */}
              {showSettingsEdit && (
                <form 
                  onSubmit={handleUpdateCampaignSettings} 
                  className="glass-surface border border-white/10 rounded-2xl p-6 space-y-4 shadow-sm text-zinc-100"
                >
                  <h3 className="text-xs font-bold text-zinc-100 uppercase tracking-wider">Configure Campaign Properties</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Campaign Name</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Campaign Description</label>
                      <input
                        type="text"
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Outreach Template Mode</label>
                      <select
                        value={editTemplateType}
                        onChange={(e) => setEditTemplateType(e.target.value)}
                        className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                      >
                        <option value="SAVED_TEMPLATE">Custom Template</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Attach Resume</label>
                      <select
                        value={editResumeId || ''}
                        onChange={(e) => setEditResumeId(e.target.value ? Number(e.target.value) : null)}
                        className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                      >
                        <option value="">No Resume Attachment</option>
                        {resumes.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}{r.description ? ` — ${r.description}` : ''}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-zinc-950/75 border border-white/10 rounded-xl">
                      <div>
                        <div className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                          Auto-Send Extension Leads
                        </div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">
                          Auto-generate email & send mail via Gmail when leads added by extension
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditAutoSendExtension(!editAutoSendExtension)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          editAutoSendExtension ? 'bg-emerald-600' : 'bg-zinc-900/80/[0.14]'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                            editAutoSendExtension ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-zinc-950/75 border border-white/10 rounded-xl">
                    <div>
                      <div className="text-xs font-bold text-zinc-100 flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5 text-rose-300" />
                        Auto-Remove @gmail from Extension
                      </div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">
                        Automatically drop personal @gmail.com addresses when leads are synced from extension
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditAutoRemoveGmailExtension(!editAutoRemoveGmailExtension)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        editAutoRemoveGmailExtension ? 'bg-rose-600' : 'bg-zinc-900/80/[0.14]'
                      }`}
                      title={editAutoRemoveGmailExtension ? 'Auto-Remove @gmail ON' : 'Auto-Remove @gmail OFF'}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          editAutoRemoveGmailExtension ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                    <div className="space-y-4 p-4 bg-zinc-950/75 border border-white/10 rounded-xl">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-zinc-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-indigo-300" />
                          Custom Email Template
                        </span>
                        <span className="text-[9.5px] text-zinc-500 font-mono">Variables: {"{firstName}"}, {"{company}"}, {"{role}"}, {"{name}"}</span>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Subject Template</label>
                        <input
                          type="text"
                          value={editTemplateSubject}
                          onChange={(e) => setEditTemplateSubject(e.target.value)}
                          placeholder="Opportunities at {company} - {role}"
                          className="rounded-xl border border-white/15 bg-zinc-900/80 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:border-violet-500 transition-colors"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Body Template</label>
                        <textarea
                          placeholder="Hi {firstName}, ..."
                          value={editTemplateBody}
                          onChange={(e) => setEditTemplateBody(e.target.value)}
                          rows={6}
                          className="rounded-xl border border-white/15 bg-zinc-900/80 p-3 text-xs text-zinc-100 focus:outline-none focus:border-violet-500 font-mono transition-colors"
                        />
                      </div>
                    </div>

                  <div className="flex flex-col gap-1.5 p-3.5 bg-rose-500/100/10 border border-rose-500/30 rounded-xl">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] text-rose-200 font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Ban className="w-3.5 h-3.5 text-rose-300" />
                        Excluded Domains & Emails (Do Not Contact)
                      </label>
                      <button
                        type="button"
                        onClick={handleSkipExcluded}
                        disabled={isSkippingExcluded}
                        className="text-[9px] font-bold px-2.5 py-1 bg-zinc-900/80 hover:bg-rose-500/100/20 text-rose-300 border border-rose-500/35 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        title="Scan active contacts and immediately set matching ones to SKIPPED"
                      >
                        {isSkippingExcluded ? 'Scanning...' : 'Skip Matching Leads Now'}
                      </button>
                    </div>
                    <textarea
                      value={editExcludedEmails}
                      onChange={(e) => setEditExcludedEmails(e.target.value)}
                      placeholder="e.g. @competitor.com, .corp.example.com, .edu, hr@company.com, noreply@domain.com"
                      rows={2}
                      className="rounded-xl border border-rose-500/30 bg-zinc-900/80 px-3.5 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-600 font-mono transition-colors"
                    />
                    <span className="text-[10px] text-zinc-400">
                      Enter domain suffixes like <code className="text-rose-300 bg-zinc-900/80 px-1 rounded border border-rose-500/30 font-mono">@competitor.com</code>, <code className="text-rose-300 bg-zinc-900/80 px-1 rounded border border-rose-500/30 font-mono">.corp.example.com</code>, or specific emails to block (comma/newline separated). The sending engine will automatically skip any email matching these.
                    </span>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowSettingsEdit(false)}
                      className="px-4 py-2 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] text-zinc-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isUpdatingSettings}
                      className="px-5 py-2 bg-violet-600 hover:bg-violet-500 text-white border border-violet-500 shadow-lg shadow-violet-600/25 font-bold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-40"
                    >
                      {isUpdatingSettings ? 'Saving Settings...' : 'Save Settings'}
                    </button>
                  </div>
                </form>
              )}

              {/* Progress Bars */}
              {(() => {
                const total = campaignDetails.contacts?.length || 0;
                if (total === 0) return null;

                const pendingAI = campaignDetails.contacts?.filter(c => c.status === 'PENDING').length || 0;
                const generating = campaignDetails.contacts?.filter(c => c.status === 'GENERATING').length || 0;
                const sent = campaignDetails.contacts?.filter(c => c.status === 'SENT').length || 0;
                const failed = campaignDetails.contacts?.filter(c => c.status === 'FAILED').length || 0;

                const isSendingActive = campaignDetails.status === 'SENDING';
                const isGeneratingActive = campaignDetails.status === 'GENERATING' || generating > 0 || (isGeneratingEmails && (generating > 0 || pendingAI > 0));

                if (isGeneratingActive) {
                  const completed = total - pendingAI - generating;
                  const percent = Math.min(100, Math.round((completed / total) * 100));
                  return (
                    <div className="glass-surface border border-white/10 rounded-2xl p-5 space-y-2.5 shadow-sm">
                      <div className="flex justify-between items-center text-[10px] uppercase font-bold tracking-wider">
                        <span className="text-zinc-200 animate-pulse flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-violet-400 animate-ping" />
                          Generative Email Drafting in Progress...
                        </span>
                        <span className="text-zinc-400 font-mono">{completed} / {total} Completed ({percent}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-zinc-900/80/[0.06] rounded-full overflow-hidden border border-white/10">
                        <div 
                          className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 rounded-full transition-all duration-500" 
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                }

                if (isSendingActive) {
                  const completed = sent + failed;
                  const percent = Math.min(100, Math.round((completed / total) * 100));
                  return (
                    <div className="glass-surface border border-white/10 rounded-2xl p-5 space-y-3 shadow-sm">
                      <div className="flex flex-wrap justify-between items-center gap-2 text-[10px] uppercase font-bold tracking-wider">
                        <span className="text-emerald-300 animate-pulse flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
                          Campaign Sending Sequence Active...
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            onClick={handleSkipQueue}
                            disabled={isSkippingQueue || (campaignDetails.contacts?.filter(c => c.status === 'READY_TO_SEND' || c.status === 'FAILED').length || 0) === 0}
                            className="flex items-center gap-1 px-2.5 py-1 bg-indigo-500/15 hover:bg-indigo-500/150/20 border border-indigo-500/30 text-indigo-300 rounded-lg text-[9px] font-bold uppercase tracking-wider transition-all shadow-xs cursor-pointer disabled:opacity-40"
                            title="Skip the queue wait time for the next email only"
                          >
                            <FastForward className="w-3 h-3 text-indigo-300" />
                            <span>{isSkippingQueue ? 'Skipping...' : 'Skip Queue (Next Email)'}</span>
                          </button>
                          <span className="text-zinc-400 font-mono">{completed} / {total} Delivered ({percent}%)</span>
                        </div>
                      </div>
                      <div className="w-full h-2.5 bg-zinc-900/80/[0.06] rounded-full overflow-hidden border border-white/10">
                        <div 
                          className="h-full bg-emerald-600 rounded-full transition-all duration-500" 
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                }

                return null;
              })()}

              {/* Status Metrics Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
                {[
                  { label: 'Total', count: campaignDetails.contacts?.length || 0, color: 'text-zinc-100' },
                  { label: 'Pending AI', count: campaignDetails.contacts?.filter(c => c.status === 'PENDING').length || 0, color: 'text-zinc-400' },
                  { label: 'Generating', count: campaignDetails.contacts?.filter(c => c.status === 'GENERATING').length || 0, color: 'text-zinc-200 animate-pulse' },
                  { label: 'Ready', count: campaignDetails.contacts?.filter(c => c.status === 'READY_TO_SEND').length || 0, color: 'text-zinc-100' },
                  { label: 'Sent', count: campaignDetails.contacts?.filter(c => c.status === 'SENT').length || 0, color: 'text-emerald-300' },
                  { label: 'Failed', count: campaignDetails.contacts?.filter(c => c.status === 'FAILED').length || 0, color: 'text-rose-300' },
                  { label: 'Skipped', count: campaignDetails.contacts?.filter(c => c.status === 'SKIPPED').length || 0, color: 'text-amber-300' }
                ].map((stat, idx) => (
                  <div key={idx} className="glass-surface border border-white/10 rounded-xl p-3 text-center shadow-xs">
                    <span className="text-[9px] text-zinc-400 uppercase tracking-widest font-bold block">{stat.label}</span>
                    <span className={`text-lg font-black mt-1 block ${stat.color}`}>{stat.count}</span>
                  </div>
                ))}
              </div>

              {/* Live Activity logs terminal */}
              <div className="glass-surface rounded-2xl overflow-hidden space-y-0 text-zinc-100">
                <div className="bg-zinc-900/90 px-4 py-2.5 border-b border-white/15 flex justify-between items-center">
                  <span className="text-[10px] font-bold text-zinc-200 uppercase tracking-widest flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500/150"></span>
                    </span>
                    Live Campaign Console
                  </span>
                  <span className="text-[9px] text-zinc-500 font-mono">Real-time activity logs</span>
                </div>
                <div className="p-4 max-h-[160px] overflow-y-auto space-y-1.5 font-mono text-[10px] leading-relaxed text-zinc-400 select-text">
                  {activityLogs.length === 0 ? (
                    <div className="text-zinc-400 text-center py-6">No recent outreach events. Start drafting or sending to stream live activity.</div>
                  ) : (
                    activityLogs.map((log) => {
                      const timeStr = new Date(log.timestamp).toLocaleTimeString();
                      const isError = log.level === 'ERROR';
                      const isWarn = log.level === 'WARN';
                      return (
                        <div key={log.id} className="flex gap-2.5 items-start">
                          <span className="text-zinc-400 flex-shrink-0">[{timeStr}]</span>
                          <span className={`flex-shrink-0 font-bold ${isError ? 'text-rose-400' : isWarn ? 'text-amber-400' : 'text-zinc-400'}`}>
                            [{log.source}]
                          </span>
                          <span className={isError ? 'text-rose-300' : isWarn ? 'text-amber-300' : 'text-zinc-200'}>
                            {log.message}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Import Contacts Section */}
              <div>
                <h3 className="text-xs font-bold text-zinc-100 uppercase tracking-wider mb-3">Add Contacts</h3>
                <ImportWizard 
                  campaignId={selectedCampId} 
                  onImportComplete={() => fetchCampaignDetails(selectedCampId)} 
                />
              </div>

              {/* Contacts Table List */}
              <div className="glass-surface rounded-2xl overflow-hidden border border-white/10 shadow-sm">
                <div className="p-4 border-b border-white/10 bg-zinc-950/75 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                    <h3 className="text-xs font-bold text-zinc-100 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Contact List</span>
                      <span className="text-[10px] font-mono font-medium text-zinc-400 lowercase">
                        ({campaignDetails.contacts?.length || 0} total)
                      </span>
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleExportCampaignCsv(campaignDetails.id, campaignDetails.name)}
                        className="text-[10px] text-zinc-300 hover:text-white font-bold flex items-center gap-1 transition-colors cursor-pointer bg-zinc-900/80 px-2.5 py-1 rounded-lg border border-white/15 shadow-2xs"
                        title="Export Contacts as CSV"
                      >
                        <Download className="w-3 h-3 text-zinc-400" />
                        Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => openShareModal({ id: campaignDetails.id, name: campaignDetails.name, contactsCount: campaignDetails.contacts?.length || 0 })}
                        className="text-[10px] text-indigo-300 hover:text-indigo-200 font-bold flex items-center gap-1 transition-colors cursor-pointer bg-zinc-900/80 px-2.5 py-1 rounded-lg border border-indigo-500/30 shadow-2xs"
                        title="Share Campaign Contacts"
                      >
                        <Share2 className="w-3 h-3 text-indigo-400" />
                        Share Contacts
                      </button>
                      {(campaignDetails.contacts?.filter(c => c.status === 'FAILED' || c.status === 'SKIPPED').length || 0) > 0 && (
                        <button
                          onClick={handleDeleteFailedContacts}
                          className="text-[10px] text-rose-300 hover:text-rose-200 font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Remove {campaignDetails.contacts?.filter(c => c.status === 'FAILED' || c.status === 'SKIPPED').length} Failed/Skipped
                        </button>
                      )}
                      {(() => {
                        const gmailCount = (campaignDetails.contacts || []).filter(
                          c => isGmailEmail(c.email) && c.status !== 'SENT'
                        ).length;
                        if (gmailCount === 0) return null;
                        return (
                          <button
                            type="button"
                            onClick={handleOpenGmailModal}
                            disabled={isDeletingGmail}
                            className="text-[10px] text-rose-300 hover:text-rose-200 font-bold flex items-center gap-1 transition-colors cursor-pointer bg-rose-500/10 hover:bg-rose-500/100/20 px-2.5 py-1 rounded-lg border border-rose-500/30 shadow-2xs"
                            title="Review and remove @gmail.com contacts (including Ready contacts)"
                          >
                            <UserMinus className="w-3 h-3 text-rose-300" />
                            Remove {gmailCount} @gmail.com
                          </button>
                        );
                      })()}
                      {(() => {
                        const allContactsCount = campaignDetails.contacts?.length || 0;
                        const filteredCount = filteredContacts.length;
                        const displayedCount = Math.min(visibleContactsCount, filteredCount);
                        const isFiltered = contactSearch.trim() || contactStatusFilter !== 'ALL';
                        return (
                          <span className="text-[10px] text-zinc-400 font-medium font-mono">
                            {isFiltered ? (
                              <span>Showing {displayedCount} of {filteredCount} filtered ({allContactsCount} total)</span>
                            ) : (
                              <span>Showing {displayedCount} of {allContactsCount} contacts</span>
                            )}
                          </span>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Search Email ID & Filter Controls */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={contactSearch}
                        onChange={(e) => setContactSearch(e.target.value)}
                        placeholder="Search email ID in campaign (e.g. name@company.com), name, or company..."
                        className="w-full pl-9 pr-8 py-2 rounded-xl border border-white/15 bg-zinc-900/80 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors shadow-2xs"
                      />
                      {contactSearch && (
                        <button
                          type="button"
                          onClick={() => setContactSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-500 hover:text-zinc-200 rounded-full cursor-pointer"
                          title="Clear email search"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={contactStatusFilter}
                        onChange={(e) => setContactStatusFilter(e.target.value)}
                        className="rounded-xl border border-white/15 bg-zinc-900/80 px-3 py-2 text-xs font-medium text-zinc-200 focus:outline-none focus:border-violet-500 transition-colors shadow-2xs cursor-pointer"
                      >
                        <option value="ALL">All Statuses ({campaignDetails.contacts?.length || 0})</option>
                        <option value="READY_TO_SEND">Ready to Send ({campaignDetails.contacts?.filter(c => c.status === 'READY_TO_SEND').length || 0})</option>
                        <option value="PENDING">Pending AI ({campaignDetails.contacts?.filter(c => c.status === 'PENDING').length || 0})</option>
                        <option value="GENERATING">Generating ({campaignDetails.contacts?.filter(c => c.status === 'GENERATING').length || 0})</option>
                        <option value="SENT">Sent ({campaignDetails.contacts?.filter(c => c.status === 'SENT').length || 0})</option>
                        <option value="FAILED">Failed ({campaignDetails.contacts?.filter(c => c.status === 'FAILED').length || 0})</option>
                        <option value="SKIPPED">Skipped ({campaignDetails.contacts?.filter(c => c.status === 'SKIPPED').length || 0})</option>
                      </select>

                      {(contactSearch.trim() || contactStatusFilter !== 'ALL') && (
                        <button
                          type="button"
                          onClick={() => {
                            setContactSearch('');
                            setContactStatusFilter('ALL');
                          }}
                          className="px-2.5 py-2 bg-zinc-900/80/[0.1] hover:bg-zinc-900/80/[0.16] text-zinc-300 font-bold rounded-xl text-[10px] transition-colors cursor-pointer shrink-0"
                          title="Reset search and filters"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 bg-zinc-950/75 text-zinc-300 uppercase font-bold text-[10px] tracking-wider">
                        <th className="p-4">Contact</th>
                        <th className="p-4">Company</th>
                        <th className="p-4">Role/Title</th>
                        <th className="p-4">Recruiter Filter</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Email Details</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {(!campaignDetails.contacts || campaignDetails.contacts.length === 0) ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-zinc-400 text-xs">
                            No contacts in this campaign. Upload CSV or paste email list above.
                          </td>
                        </tr>
                      ) : filteredContacts.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-8 text-center text-zinc-400 text-xs">
                            <Mail className="w-6 h-6 text-zinc-400 mx-auto mb-1.5" />
                            <p className="font-bold text-zinc-200">
                              No contacts match "{contactSearch}"{contactStatusFilter !== 'ALL' ? ` with status ${contactStatusFilter}` : ''}
                            </p>
                            <p className="text-[11px] text-zinc-500 mt-0.5">Try searching for a different email ID or resetting filters.</p>
                            <button
                              type="button"
                              onClick={() => {
                                setContactSearch('');
                                setContactStatusFilter('ALL');
                              }}
                              className="mt-3 px-3.5 py-1.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-300 font-bold rounded-xl text-[10px] transition-colors cursor-pointer"
                            >
                              Clear Filter
                            </button>
                          </td>
                        </tr>
                      ) : (
                        filteredContacts.slice(0, visibleContactsCount).map((contact) => (
                          <tr key={contact.id} className="hover:bg-zinc-900/80/[0.04] transition-colors">
                            <td className="p-4">
                              <div className="font-bold text-zinc-100">
                                {contact.firstName ? `${contact.firstName} ${contact.lastName || ''}` : 'Recruiter'}
                              </div>
                              <div className={`text-[10px] font-mono font-medium mt-0.5 inline-block ${
                                contactSearch.trim() && contact.email.toLowerCase().includes(contactSearch.trim().toLowerCase())
                                  ? 'text-indigo-300 bg-indigo-500/15 border border-indigo-500/30 px-1.5 py-0.5 rounded'
                                  : 'text-zinc-400'
                              }`}>
                                {contact.email}
                              </div>
                            </td>
                            <td className="p-4 text-zinc-200 font-medium">{contact.company || '—'}</td>
                            <td className="p-4 text-zinc-300 font-medium">{contact.title || contact.role || '—'}</td>
                            <td className="p-4">
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold border border-white/10 bg-zinc-900/80/[0.06] text-zinc-300 uppercase">
                                {contact.isTechnical ? 'Technical' : 'General'}
                              </span>
                            </td>
                            <td className="p-4">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase border ${
                                contact.status === 'SENT' 
                                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                                  : contact.status === 'READY_TO_SEND'
                                  ? 'bg-zinc-900/80/[0.06] border-white/15 text-zinc-100'
                                  : contact.status === 'FAILED'
                                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                                  : contact.status === 'SKIPPED'
                                  ? 'bg-amber-500/15 border-amber-500/30 text-amber-200'
                                  : 'bg-zinc-900/80/[0.06] border-white/10 text-zinc-300'
                              }`}>
                                {contact.status}
                              </span>
                            </td>
                            <td className="p-4">
                              {contact.emailSubject ? (
                                <div className="flex items-center gap-3">
                                  <button
                                    onClick={() => openContactEditor(contact)}
                                    className="flex items-center gap-1.5 text-[10px] text-zinc-300 hover:text-white font-bold transition-colors cursor-pointer"
                                  >
                                    <Sparkles className="w-3.5 h-3.5 text-zinc-300" />
                                    <span>Review Email</span>
                                  </button>
                                  <button
                                    onClick={() => handleRegenerateContactDirect(contact.id)}
                                    className="flex items-center gap-1.5 text-[10px] text-zinc-400 hover:text-zinc-100 font-medium transition-colors cursor-pointer"
                                    title="Regenerate this specific email using AI"
                                  >
                                    <Cpu className="w-3.5 h-3.5 text-zinc-300" />
                                    <span>Regen</span>
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-3">
                                  <span className="flex items-center gap-1 text-[10px] text-zinc-500">
                                    <MailQuestion className="w-3 h-3" />
                                    <span>No Email Gen</span>
                                  </span>
                                  <button
                                    onClick={() => handleRegenerateContactDirect(contact.id)}
                                    className="flex items-center gap-1.5 text-[10px] text-zinc-300 hover:text-white font-bold transition-colors cursor-pointer"
                                    title="Generate email for this contact using AI"
                                  >
                                    <Cpu className="w-3.5 h-3.5 text-zinc-300" />
                                    <span>Generate</span>
                                  </button>
                                </div>
                              )}
                            </td>
                            <td className="p-4 text-center">
                              <button
                                onClick={() => handleDeleteContact(contact.id)}
                                className="p-1.5 text-zinc-500 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
                              >
                                <UserMinus className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Progressive Infinite Scroll Sentinel & Load Controls */}
                {(() => {
                  const allCount = filteredContacts.length;
                  const displayedCount = Math.min(visibleContactsCount, allCount);

                  if (allCount === 0) return null;

                  if (visibleContactsCount < allCount) {
                    return (
                      <div 
                        ref={loadMoreSentinelRef}
                        className="p-4 bg-zinc-950/75 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-300 font-medium"
                      >
                        <span className="text-[11px] text-zinc-400 font-mono flex items-center gap-2">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-zinc-950/750"></span>
                          </span>
                          Scroll down to load next 50 contacts ({displayedCount} / {allCount} loaded)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setVisibleContactsCount(prev => Math.min(prev + 50, allCount))}
                            className="px-3.5 py-1.5 bg-zinc-900/80/[0.06] border border-white/15 text-zinc-200 hover:bg-violet-600 hover:text-white hover:border-violet-500 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-all cursor-pointer shadow-xs"
                          >
                            Load 50 More (+50)
                          </button>
                          <button
                            type="button"
                            onClick={() => setVisibleContactsCount(allCount)}
                            className="px-3.5 py-1.5 bg-zinc-900/80/[0.1] border border-white/15 hover:bg-zinc-900/80/[0.16] text-zinc-200 font-bold rounded-xl text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                          >
                            Load All ({allCount})
                          </button>
                        </div>
                      </div>
                    );
                  }

                  if (allCount > 50) {
                    return (
                      <div className="p-3 bg-zinc-950/75 border-t border-white/10 text-center text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                        All {allCount} contacts loaded
                      </div>
                    );
                  }

                  return null;
                })()}
              </div>

              {/* Edit Contact / Email Preview modal overlay */}
              {editContact && (
                <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
                  <div className="w-full max-w-2xl glass-surface-strong rounded-3xl border border-white/15 text-zinc-100 p-6 space-y-4 shadow-xl text-zinc-100">
                    <div className="flex justify-between items-center border-b border-white/[0.07] pb-3">
                      <div>
                        <h3 className="text-xs font-bold text-zinc-100 uppercase tracking-wider">Review Generated Outreach Email</h3>
                        <p className="text-[10px] text-zinc-400">Contact: {editContact.email}</p>
                      </div>
                      <button
                        onClick={() => handleRegenerateContactAI()}
                        disabled={isSavingContact}
                        className="flex items-center gap-1 px-3 py-1.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-[10px] text-zinc-200 font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-40"
                      >
                        <Cpu className="w-3.5 h-3.5 text-zinc-300" />
                        Regen with AI
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Subject Line</label>
                        <input
                          type="text"
                          value={contactSubject}
                          onChange={(e) => setContactSubject(e.target.value)}
                          className="rounded-xl border border-white/15 bg-zinc-950/75 px-3.5 py-2 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 transition-colors"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Body Email (HTML/Text)</label>
                        <textarea
                          value={contactBody}
                          onChange={(e) => setContactBody(e.target.value)}
                          rows={10}
                          className="rounded-xl border border-white/15 bg-zinc-950/75 p-3.5 text-xs text-zinc-100 focus:outline-none focus:bg-zinc-950 focus:border-violet-500 font-mono leading-relaxed transition-colors"
                        />
                        <div className="flex items-start gap-1.5 p-2 bg-zinc-950/75 border border-white/10 rounded-lg">
                          <span className="text-[9.5px] text-zinc-500 font-semibold uppercase tracking-wider shrink-0">Footer:</span>
                          <span className="text-[9.5px] text-zinc-500 italic leading-tight">
                            "If you'd prefer not to hear from me regarding this, please reply 'unsubscribe' or <u className="underline cursor-pointer">click here to unsubscribe</u> and I will not contact you again."
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-white/[0.07]">
                      <button
                        onClick={async () => {
                          const text = `Subject: ${contactSubject}\n\n${contactBody}`;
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
                            } catch (e) {
                              const textArea = document.createElement('textarea');
                              textArea.value = text;
                              document.body.appendChild(textArea);
                              textArea.select();
                              document.execCommand('copy');
                              document.body.removeChild(textArea);
                            }
                          }
                          alert('Email details copied to clipboard!');
                        }}
                        type="button"
                        className="px-3.5 py-2 bg-zinc-900/80/[0.06] border border-white/10 hover:bg-zinc-900/80/[0.12] text-zinc-300 font-bold rounded-xl text-[10px] transition-colors cursor-pointer"
                      >
                        Copy to Clipboard
                      </button>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditContact(null)}
                          className="px-4 py-2 bg-zinc-900/80/[0.06] border border-white/10 hover:bg-zinc-900/80/[0.12] text-zinc-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={saveContactEdits}
                          disabled={isSavingContact}
                          className="px-5 py-2 bg-violet-600 hover:bg-violet-500 text-white border border-violet-500 shadow-lg shadow-violet-600/25 font-bold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-40"
                        >
                          {isSavingContact ? 'Saving...' : 'Save & Set Ready'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          ) : (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-zinc-500 mx-auto"></div>
            </div>
          )}
        </>
      )}

      {/* Share Campaign Modal */}
      {shareModalCampaign && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-surface-strong rounded-3xl max-w-lg w-full border border-white/15 text-zinc-100 shadow-2xl p-6 relative">
            <button
              onClick={() => {
                setShareModalCampaign(null);
                setShareToken('');
              }}
              className="absolute top-5 right-5 text-zinc-500 hover:text-zinc-300 transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-100">Share Campaign Contacts</h3>
                <p className="text-xs text-zinc-400 font-medium truncate max-w-[340px]">
                  {shareModalCampaign.name}
                </p>
              </div>
            </div>

            <p className="text-sm text-zinc-300 mb-5 leading-relaxed">
              Anyone with this shareable link or code can import this campaign&apos;s contacts into their {APP_CONFIG.appName} account and immediately start sending outreach emails.
            </p>

            {isGeneratingShare ? (
              <div className="py-8 flex flex-col items-center justify-center text-zinc-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin text-violet-300" />
                <span className="text-xs font-semibold">Generating secure share link...</span>
              </div>
            ) : shareToken ? (
              <div className="space-y-4">
                {/* Share Link */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                    Shareable Link
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}/campaigns?import_share=${shareToken}`}
                      className="flex-1 bg-zinc-950/75 border border-white/10 text-zinc-300 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/campaigns?import_share=${shareToken}`);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className="px-3 py-2 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedLink ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLink ? 'Copied' : 'Copy Link'}</span>
                    </button>
                  </div>
                </div>

                {/* Share Code / Token */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                    Share Code (Token)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={shareToken}
                      className="flex-1 bg-zinc-950/75 border border-white/10 text-zinc-300 rounded-xl px-3 py-2 text-xs font-mono truncate focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(shareToken);
                        setCopiedCode(true);
                        setTimeout(() => setCopiedCode(false), 2000);
                      }}
                      className="px-3 py-2 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] text-zinc-300 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedCode ? 'Copied' : 'Copy Code'}</span>
                    </button>
                  </div>
                </div>

                {/* Quick actions: CSV export & copy emails */}
                <div className="pt-2 border-t border-white/[0.07] grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportCampaignCsv(shareModalCampaign.id, shareModalCampaign.name)}
                    disabled={isExportingCsv}
                    className="px-3 py-2 bg-zinc-950/75 hover:bg-zinc-900/80/[0.08] border border-white/10 text-zinc-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-zinc-300" />
                    <span>{isExportingCsv ? 'Exporting...' : 'Export CSV File'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyEmails(shareModalCampaign.id)}
                    className="px-3 py-2 bg-zinc-950/75 hover:bg-zinc-900/80/[0.08] border border-white/10 text-zinc-300 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedEmails ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-300" />}
                    <span>{copiedEmails ? 'Emails Copied!' : 'Copy All Emails'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-rose-400 font-medium">Failed to generate share link. Please try again.</p>
            )}

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShareModalCampaign(null);
                  setShareToken('');
                }}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-600/25 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Shared Campaign Modal */}
      {showImportSharedModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="glass-surface-strong rounded-3xl max-w-lg w-full border border-white/15 text-zinc-100 shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setShowImportSharedModal(false);
                setImportShareInput('');
                setSharedPreviewData(null);
              }}
              className="absolute top-5 right-5 text-zinc-500 hover:text-zinc-300 transition-colors p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-zinc-100">Import Shared Campaign</h3>
                <p className="text-xs text-zinc-400 font-medium">
                  Paste a share link or share code to import contacts and start outreach.
                </p>
              </div>
            </div>

            <form onSubmit={handleConfirmImportShared} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider block mb-1">
                  Share Link or Code
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={importShareInput}
                    onChange={(e) => {
                      setImportShareInput(e.target.value);
                      if (sharedPreviewData) setSharedPreviewData(null);
                    }}
                    placeholder="Paste link (https://.../campaigns?import_share=...) or share code"
                    className="flex-1 bg-zinc-950/75 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500 text-zinc-200"
                  />
                  <button
                    type="button"
                    onClick={() => fetchSharedPreview()}
                    disabled={isLoadingSharedPreview || !importShareInput.trim()}
                    className="px-3 py-2 bg-violet-600 hover:bg-violet-500 text-white shadow-lg shadow-violet-600/25 font-bold rounded-xl text-xs transition-colors cursor-pointer shrink-0 disabled:opacity-40"
                  >
                    {isLoadingSharedPreview ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Inspect'}
                  </button>
                </div>
              </div>

              {sharedPreviewData && (
                <div className="bg-zinc-950/75 border border-white/10 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">Campaign</span>
                      <h4 className="text-sm font-bold text-zinc-100">{sharedPreviewData.campaignName}</h4>
                    </div>
                    <span className="px-2.5 py-1 bg-violet-500/20 text-violet-300 font-bold rounded-lg text-xs">
                      {sharedPreviewData.totalContacts} Contacts
                    </span>
                  </div>

                  {sharedPreviewData.description && (
                    <p className="text-xs text-zinc-400">{sharedPreviewData.description}</p>
                  )}

                  <div>
                    <label className="text-xs font-bold text-zinc-300 block mb-1">
                      New Campaign Name in your workspace
                    </label>
                    <input
                      type="text"
                      required
                      value={newImportCampName}
                      onChange={(e) => setNewImportCampName(e.target.value)}
                      className="w-full glass-surface border border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-zinc-200 focus:outline-none focus:ring-2 focus:ring-violet-500/25 focus:border-violet-500"
                    />
                  </div>

                  {sharedPreviewData.previewContacts && sharedPreviewData.previewContacts.length > 0 && (
                    <div className="pt-2 border-t border-white/10">
                      <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider block mb-1.5">
                        Sample Contacts
                      </span>
                      <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                        {sharedPreviewData.previewContacts.map((c: any, idx: number) => (
                          <div key={idx} className="flex items-center justify-between text-xs bg-zinc-900/80 p-2 rounded-lg border border-white/[0.07]">
                            <div>
                              <span className="font-semibold text-zinc-200">{c.name || 'Unnamed'}</span>
                              <span className="text-zinc-500 ml-1.5 text-[11px]">{c.email}</span>
                            </div>
                            <span className="text-zinc-400 text-[11px] truncate max-w-[120px]">{c.company || c.role || ''}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="p-2.5 bg-violet-500/15 border border-violet-500/25 rounded-xl text-violet-300 text-xs">
                    Imported contacts will be added with <strong>PENDING</strong> status. Duplicate contacts across campaigns will automatically be flagged.
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => {
                    setShowImportSharedModal(false);
                    setImportShareInput('');
                    setSharedPreviewData(null);
                  }}
                  className="px-4 py-2 bg-zinc-900/80/[0.06] border border-white/10 hover:bg-zinc-900/80/[0.12] text-zinc-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isImportingShared || (!sharedPreviewData && !importShareInput.trim())}
                  className="px-5 py-2 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-40 flex items-center gap-1.5"
                >
                  {isImportingShared ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Importing...</span>
                    </>
                  ) : (
                    <span>Import Contacts</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review & Remove @gmail.com Emails Modal */}
      {showGmailModal && campaignDetails && (() => {
        const allGmailContacts = (campaignDetails.contacts || []).filter(
          c => isGmailEmail(c.email) && c.status !== 'SENT'
        );
        const filteredGmailContacts = allGmailContacts.filter(c => {
          if (!gmailSearchTerm.trim()) return true;
          const term = gmailSearchTerm.toLowerCase();
          const email = (c.email || '').toLowerCase();
          const name = `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase();
          const company = (c.company || '').toLowerCase();
          return email.includes(term) || name.includes(term) || company.includes(term);
        });

        const readyCount = allGmailContacts.filter(c => c.status === 'READY_TO_SEND').length;
        const pendingCount = allGmailContacts.filter(c => c.status === 'PENDING').length;
        const isAllSelected = allGmailContacts.length > 0 && selectedGmailIds.length === allGmailContacts.length;

        const handleToggleSelectAll = () => {
          if (isAllSelected) {
            setSelectedGmailIds([]);
          } else {
            setSelectedGmailIds(allGmailContacts.map(c => c.id));
          }
        };

        const handleToggleContact = (id: number) => {
          setSelectedGmailIds(prev => 
            prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
          );
        };

        return (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="glass-surface-strong rounded-3xl max-w-2xl w-full border border-white/15 text-zinc-100 shadow-2xl p-6 relative max-h-[90vh] flex flex-col">
              {/* Close Button */}
              <button
                onClick={() => setShowGmailModal(false)}
                className="absolute top-5 right-5 text-zinc-500 hover:text-zinc-300 transition-colors p-1 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Modal Header */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-300 shrink-0">
                  <UserMinus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-zinc-100">Review & Remove @gmail.com Emails</h3>
                  <p className="text-xs text-zinc-400 font-medium">
                    {allGmailContacts.length} personal Gmail addresses found in <strong className="text-zinc-300">{campaignDetails.name}</strong>
                  </p>
                </div>
              </div>

              {/* Status Breakdown Pills */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <div className="bg-zinc-950/75 border border-white/10 rounded-xl p-2.5 text-center">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block">Total Gmail</span>
                  <span className="text-base font-extrabold text-zinc-200">{allGmailContacts.length}</span>
                </div>
                <div className="bg-emerald-500/15 border border-emerald-500/30 rounded-xl p-2.5 text-center">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider block">Ready to Send</span>
                  <span className="text-base font-extrabold text-emerald-300">{readyCount}</span>
                </div>
                <div className="bg-violet-500/15 border border-violet-500/30 rounded-xl p-2.5 text-center">
                  <span className="text-[10px] font-bold text-violet-300 uppercase tracking-wider block">Pending</span>
                  <span className="text-base font-extrabold text-violet-300">{pendingCount}</span>
                </div>
              </div>

              {/* Filter & Copy Toolbar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mb-3">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    value={gmailSearchTerm}
                    onChange={(e) => setGmailSearchTerm(e.target.value)}
                    placeholder="Search in Gmail list..."
                    className="w-full bg-zinc-950/75 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500/50"
                  />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyGmailEmails}
                    className="px-3 py-1.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-300 font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Copy all @gmail.com email addresses to clipboard"
                  >
                    {copiedGmailList ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
                    <span>{copiedGmailList ? 'Emails Copied!' : 'Copy All Emails'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleSelectAll}
                    className="px-3 py-1.5 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {isAllSelected ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
              </div>

              {/* Scrollable Email List */}
              <div className="flex-1 overflow-y-auto border border-white/10 rounded-xl divide-y divide-white/[0.06] bg-zinc-950/60 mb-4 max-h-[340px]">
                {filteredGmailContacts.length === 0 ? (
                  <div className="p-8 text-center text-xs text-zinc-500">
                    No contacts matching search query.
                  </div>
                ) : (
                  filteredGmailContacts.map((contact) => {
                    const isSelected = selectedGmailIds.includes(contact.id);
                    const name = [contact.firstName, contact.lastName].filter(Boolean).join(' ') || 'Unnamed Contact';

                    return (
                      <div
                        key={contact.id}
                        onClick={() => handleToggleContact(contact.id)}
                        className={`p-3 flex items-center gap-3 transition-colors cursor-pointer ${
                          isSelected ? 'bg-rose-500/100/10 hover:bg-rose-500/100/15' : 'bg-zinc-900/40 hover:bg-zinc-900/80/[0.04]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleContact(contact.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="rounded border-white/15 text-rose-300 focus:ring-0 w-4 h-4 cursor-pointer shrink-0"
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-zinc-100 truncate">
                              {contact.email}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                              contact.status === 'READY_TO_SEND'
                                ? 'bg-emerald-500/150/20 text-emerald-200 border border-emerald-500/30'
                                : contact.status === 'PENDING'
                                ? 'bg-amber-500/150/20 text-amber-200 border border-amber-500/30'
                                : contact.status === 'FAILED'
                                ? 'bg-rose-500/100/20 text-rose-200 border border-rose-500/30'
                                : 'bg-zinc-900/80/[0.06] text-zinc-300 border border-white/10'
                            }`}>
                              {contact.status === 'READY_TO_SEND' ? 'Ready' : contact.status}
                            </span>
                          </div>

                          <div className="text-[11px] text-zinc-400 mt-0.5 truncate flex items-center gap-2">
                            <span className="font-medium text-zinc-300">{name}</span>
                            {contact.company && (
                              <>
                                <span>•</span>
                                <span>{contact.company}</span>
                              </>
                            )}
                            {contact.role && (
                              <>
                                <span>•</span>
                                <span className="text-zinc-500">{contact.role}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Warning Notice */}
              <div className="p-3 bg-rose-500/100/15 border border-rose-500/30 rounded-xl text-rose-300 text-xs mb-4 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <span>
                  Removing these contacts will permanently delete them from this campaign (including those in Ready status). They will not receive any outreach emails.
                </span>
              </div>

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-white/[0.07] shrink-0">
                <span className="text-xs text-zinc-400 font-medium">
                  {selectedGmailIds.length} of {allGmailContacts.length} selected for removal
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowGmailModal(false)}
                    className="px-4 py-2 bg-zinc-900/80/[0.06] hover:bg-zinc-900/80/[0.12] border border-white/10 text-zinc-300 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRemoveGmail}
                    disabled={isDeletingGmail || selectedGmailIds.length === 0}
                    className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-all cursor-pointer disabled:opacity-40 flex items-center gap-1.5 shadow-sm"
                  >
                    {isDeletingGmail ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Removing...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove {selectedGmailIds.length} Email{selectedGmailIds.length !== 1 ? 's' : ''}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
