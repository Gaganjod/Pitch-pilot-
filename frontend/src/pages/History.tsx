import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Eye,
  Mail,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { EmailHistory } from '../types';
import { Glass } from '../components/glass/Glass';

export const History: React.FC = () => {
  const [history, setHistory] = useState<EmailHistory[]>([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<EmailHistory | null>(null);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/history?search=${encodeURIComponent(search)}`);
      if (!response.ok) {
        setHistory([]);
        return;
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        setHistory(data);
      } else if (data?.history && Array.isArray(data.history)) {
        setHistory(data.history);
      } else {
        setHistory([]);
      }
    } catch (error) {
      console.error('Failed to fetch email history:', error);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      fetchHistory();
    }, 300);
    return () => clearTimeout(delayDebounce);
  }, [search]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Search Controls */}
      <Glass variant="surface" radius="outer" className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-display font-bold text-zinc-100">Outreach Dispatch History</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Searchable ledger of every sent email and delivery error captured across your campaigns.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search recipient, company, subject..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-zinc-950/75 border border-white/10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={fetchHistory}
            title="Refresh history"
            className="p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-zinc-300 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-violet-400' : ''}`} />
          </button>
        </div>
      </Glass>

      {/* Table */}
      <Glass variant="surface" radius="outer" className="overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <div className="w-6 h-6 rounded-full border-2 border-zinc-800 border-t-violet-500 animate-spin" />
            <span className="text-xs">Loading outreach history...</span>
          </div>
        ) : history.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Mail className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm font-semibold text-zinc-300">No outreach dispatches found</p>
            <p className="text-xs text-zinc-500">
              {search ? 'Try clearing or shortening your search query.' : 'Dispatched campaign emails will appear here.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-zinc-950/50 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  <th className="py-3.5 px-4">Recipient</th>
                  <th className="py-3.5 px-4">Subject</th>
                  <th className="py-3.5 px-4">Campaign</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Sent At</th>
                  <th className="py-3.5 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs">
                {history.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-white/[0.03] transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-zinc-100">
                        {[item.contact?.firstName, item.contact?.lastName].filter(Boolean).join(' ') ||
                          item.contact?.email ||
                          `Contact #${item.contactId}`}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-400">
                        {item.contact?.email}
                        {item.contact?.company ? ` · ${item.contact.company}` : ''}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="text-zinc-200 truncate font-medium">{item.subject}</div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08] text-[11px] text-zinc-300">
                        {item.campaign?.name || `Campaign #${item.campaignId}`}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {item.status === 'SENT' ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                          <CheckCircle2 className="w-3 h-3" />
                          Sent
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/25 text-rose-300 text-[10px] font-bold uppercase tracking-wider">
                          <XCircle className="w-3 h-3" />
                          Failed
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-[11px] font-mono text-zinc-400 whitespace-nowrap">
                      {new Date(item.sentAt).toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedItem(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-[11px] font-semibold text-violet-200 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Glass>

      {/* Inspector Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <Glass variant="strong" radius="outer" className="max-w-2xl w-full p-6 space-y-5 border border-white/15 max-h-[90vh] flex flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="text-base font-display font-bold text-white">{selectedItem.subject}</h3>
                <p className="text-xs font-mono text-zinc-400 mt-1">
                  To: {selectedItem.contact?.email || `Contact #${selectedItem.contactId}`}
                  {selectedItem.gmailMessageId ? ` · MsgID: ${selectedItem.gmailMessageId}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedItem.errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 font-mono">
                Error: {selectedItem.errorMsg}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 rounded-2xl bg-zinc-950/75 border border-white/[0.08] text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
              {selectedItem.body}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] text-[11px] text-zinc-400">
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Calendar className="w-3.5 h-3.5 text-violet-400" />
                {new Date(selectedItem.sentAt).toLocaleString()}
              </span>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </Glass>
        </div>
      )}
    </div>
  );
};
