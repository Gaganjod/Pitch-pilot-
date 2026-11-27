import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Info,
  RefreshCw,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Log } from '../types';
import { Glass } from '../components/glass/Glass';

const SOURCES = ['CSV_IMPORT', 'EMAIL_GENERATION', 'EMAIL_SENDING', 'OAUTH', 'API'] as const;
const LEVELS = ['INFO', 'WARN', 'ERROR'] as const;

export const Logs: React.FC = () => {
  const [logs, setLogs] = useState<Log[]>([]);
  const [source, setSource] = useState('');
  const [level, setLevel] = useState('');
  const [limit, setLimit] = useState(100);
  const [isLoading, setIsLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const url = `/api/logs?limit=${limit}&source=${encodeURIComponent(source)}&level=${encodeURIComponent(level)}`;
      const response = await fetch(url);
      if (!response.ok) {
        setLogs([]);
        return;
      }
      const data = await response.json();
      setLogs(
        Array.isArray(data)
          ? data
          : data?.logs && Array.isArray(data.logs)
          ? data.logs
          : []
      );
    } catch (error) {
      console.error('Failed to fetch logs:', error);
      setLogs([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [source, level, limit]);

  const handleClearLogs = async () => {
    if (!window.confirm('Clear all activity logs? This cannot be undone.')) return;
    setIsClearing(true);
    try {
      await fetch('/api/logs/clear', { method: 'POST' });
      await fetchLogs();
    } catch (error) {
      console.error('Failed to clear logs:', error);
    } finally {
      setIsClearing(false);
    }
  };

  const renderLevelBadge = (lvl: Log['level']) => {
    if (lvl === 'ERROR') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-bold uppercase">
          <XCircle className="w-3 h-3" />
          ERROR
        </span>
      );
    }
    if (lvl === 'WARN') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold uppercase">
          <AlertTriangle className="w-3 h-3" />
          WARN
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-[10px] font-bold uppercase">
        <Info className="w-3 h-3" />
        INFO
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Filter Bar */}
      <Glass variant="surface" radius="outer" className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-display font-bold text-zinc-100">System Activity Logs</h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Real-time diagnostic trace of OAuth events, CSV imports, AI generation, and dispatch engine execution.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value="">All Sources</option>
            {SOURCES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value="">All Levels</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value={20}>20 lines</option>
            <option value={50}>50 lines</option>
            <option value={100}>100 lines</option>
            <option value={250}>250 lines</option>
          </select>

          <button
            type="button"
            onClick={fetchLogs}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-violet-400' : ''}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleClearLogs}
            disabled={isClearing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-xs font-semibold text-rose-300 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
        </div>
      </Glass>

      {/* Log Stream Table */}
      <Glass variant="surface" radius="outer" className="overflow-hidden">
        {isLoading ? (
          <div className="p-12 flex flex-col items-center justify-center gap-3 text-zinc-400">
            <div className="w-6 h-6 rounded-full border-2 border-zinc-800 border-t-violet-500 animate-spin" />
            <span className="text-xs">Loading system logs...</span>
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Terminal className="w-8 h-8 text-zinc-600 mx-auto" />
            <p className="text-sm font-semibold text-zinc-300">No log entries recorded</p>
            <p className="text-xs text-zinc-500">
              System events will stream here as campaigns run or contacts sync.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] bg-zinc-950/50 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Level</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Message</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs font-mono">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-white/[0.03] transition-colors align-top">
                    <td className="py-3 px-4 text-[11px] text-zinc-500 whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{renderLevelBadge(entry.level)}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[10px] text-zinc-300">
                        {entry.source}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-sans text-zinc-200">
                      <div>{entry.message}</div>
                      {entry.details && (
                        <div className="mt-1 text-[11px] font-mono text-zinc-500 break-all">
                          {entry.details}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Glass>
    </div>
  );
};
