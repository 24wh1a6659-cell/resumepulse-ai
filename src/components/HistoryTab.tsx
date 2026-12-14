import { useState } from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  Download,
  FileDown,
  FileJson,
  FileSearch,
  FileText,
  History as HistoryIcon,
  Trash2,
} from 'lucide-react';
import type { AnalysisHistoryItem } from '../types/analysis';
import {
  exportAnalysisAsJson,
  exportAnalysisAsMarkdown,
  exportAnalysisAsPdf,
} from '../utils/exportReport';

interface HistoryTabProps {
  history: AnalysisHistoryItem[];
  activeScanId: string | null;
  onSelectScan: (id: string) => void;
  onDeleteScan: (id: string) => void;
  onClearHistory: () => void;
  onGoToAnalyze: () => void;
}

export function HistoryTab({
  history,
  activeScanId,
  onSelectScan,
  onDeleteScan,
  onClearHistory,
  onGoToAnalyze,
}: HistoryTabProps) {
  const safeHistory = history ?? [];
  const [compareMode, setCompareMode] = useState(false);
  const [baseId, setBaseId] = useState<string>(safeHistory[1]?.id || safeHistory[0]?.id || '');
  const [targetId, setTargetId] = useState<string>(safeHistory[0]?.id || '');

  if (safeHistory.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs p-8 sm:p-10 text-center max-w-xl mx-auto mt-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
          <HistoryIcon className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          No saved resume scans yet
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          Completed resume analyses are automatically saved in this browser so you can compare ATS improvements and export PDF, Markdown, or JSON reports anytime.
        </p>
        <button
          type="button"
          onClick={onGoToAnalyze}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 shadow-xs cursor-pointer"
        >
          <FileSearch className="h-4 w-4" />
          Analyze a Resume
        </button>
      </div>
    );
  }

  const baseScan = safeHistory.find((h) => h?.id === baseId) ?? safeHistory[1] ?? safeHistory[0];
  const targetScan = safeHistory.find((h) => h?.id === targetId) ?? safeHistory[0];

  const renderDeltaBadge = (diff: number) => {
    const label = diff > 0 ? `+${diff}` : `${diff}`;
    const cls =
      diff > 0
        ? 'text-emerald-600 dark:text-emerald-400'
        : diff < 0
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-zinc-500';
    return <span className={`font-mono text-xs font-semibold tabular-nums ${cls}`}>{label}</span>;
  };

  const baseMatched = baseScan?.result?.jobMatch?.matchedKeywords ?? [];
  const targetMatched = targetScan?.result?.jobMatch?.matchedKeywords ?? [];
  const targetMissing = targetScan?.result?.jobMatch?.missingKeywords ?? [];
  const newlyMatched = targetMatched.filter((k) => !baseMatched.includes(k));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Session History
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Switch between past resume scans, compare version progress side-by-side, or export PDF summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {safeHistory.length >= 2 && (
            <button
              type="button"
              onClick={() => setCompareMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors duration-150 shadow-xs whitespace-nowrap shrink-0 cursor-pointer ${
                compareMode
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                  : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {compareMode ? 'Back to History Table' : 'Compare Versions'}
            </button>
          )}

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 transition-colors duration-150 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear History
          </button>
        </div>
      </div>

      {compareMode && safeHistory.length >= 2 && baseScan && targetScan ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Baseline Scan (Version A)
              </label>
              <select
                value={baseScan.id}
                onChange={(e) => setBaseId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {safeHistory.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h?.result?.candidateProfile?.fullName || 'Candidate'} — {h?.fileName} ({h?.result?.atsReadiness?.overallScore ?? 0}/100)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                Comparison Scan (Version B)
              </label>
              <select
                value={targetScan.id}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {safeHistory.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h?.result?.candidateProfile?.fullName || 'Candidate'} — {h?.fileName} ({h?.result?.atsReadiness?.overallScore ?? 0}/100)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {[
              {
                label: 'Overall ATS Readiness',
                a: baseScan?.result?.atsReadiness?.overallScore ?? 0,
                b: targetScan?.result?.atsReadiness?.overallScore ?? 0,
              },
              {
                label: 'Job / Role Match Score',
                a: baseScan?.result?.jobMatch?.score ?? 0,
                b: targetScan?.result?.jobMatch?.score ?? 0,
              },
              {
                label: 'Section Completeness',
                a: baseScan?.result?.atsReadiness?.subScores?.sectionCompleteness?.score ?? 0,
                b: targetScan?.result?.atsReadiness?.subScores?.sectionCompleteness?.score ?? 0,
              },
              {
                label: 'Action Verbs',
                a: baseScan?.result?.atsReadiness?.subScores?.actionVerbs?.score ?? 0,
                b: targetScan?.result?.atsReadiness?.subScores?.actionVerbs?.score ?? 0,
              },
              {
                label: 'Quantified Impact',
                a: baseScan?.result?.atsReadiness?.subScores?.quantifiedImpact?.score ?? 0,
                b: targetScan?.result?.atsReadiness?.subScores?.quantifiedImpact?.score ?? 0,
              },
              {
                label: 'Formatting & Readability',
                a: baseScan?.result?.atsReadiness?.subScores?.formattingReadability?.score ?? 0,
                b: targetScan?.result?.atsReadiness?.subScores?.formattingReadability?.score ?? 0,
              },
            ].map((row) => (
              <div key={row.label} className="py-3 flex items-center justify-between gap-4 text-sm">
                <span className="font-medium text-zinc-800 dark:text-zinc-100">{row.label}</span>
                <div className="flex items-center gap-6 font-mono tabular-nums text-xs">
                  <span className="text-zinc-500 dark:text-zinc-400">A: {row.a}</span>
                  <span className="text-zinc-900 dark:text-zinc-50 font-semibold">B: {row.b}</span>
                  <span className="w-12 text-right">{renderDeltaBadge(row.b - row.a)}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
            <div>
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                Newly Matched Keywords in Version B
              </div>
              <div className="flex flex-wrap gap-1.5">
                {newlyMatched.map((kw) => (
                  <span
                    key={kw}
                    className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300"
                  >
                    <Check className="h-3 w-3" />
                    {kw}
                  </span>
                ))}
                {newlyMatched.length === 0 && (
                  <span className="text-xs text-zinc-500">
                    No newly added matched keywords between these two scans.
                  </span>
                )}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                Remaining Missing Keywords in Version B
              </div>
              <div className="flex flex-wrap gap-1.5">
                {targetMissing.map((kw) => (
                  <span
                    key={kw}
                    className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-800 dark:text-amber-300"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  <th className="py-3.5 px-5">Candidate &amp; File</th>
                  <th className="py-3.5 px-5">Target Benchmark</th>
                  <th className="py-3.5 px-5 text-right">ATS Score</th>
                  <th className="py-3.5 px-5 text-right">Match</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-sm">
                {safeHistory.map((item, idx) => {
                  const isActive = item?.id === activeScanId;
                  const prevScan = safeHistory[idx + 1];
                  const atsScore = item?.result?.atsReadiness?.overallScore ?? 0;
                  const prevAts = prevScan?.result?.atsReadiness?.overallScore;
                  const atsDelta = typeof prevAts === 'number' ? atsScore - prevAts : null;

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors duration-150 ${
                        isActive
                          ? 'bg-indigo-500/[0.06] dark:bg-indigo-500/10'
                          : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <td className="py-4 px-5">
                        <div className="font-medium text-zinc-900 dark:text-zinc-50">
                          {item?.result?.candidateProfile?.fullName || 'Candidate'}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="truncate max-w-[200px]">{item?.fileName || 'resume'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {new Date(item?.createdAt || Date.now()).toLocaleDateString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-5">
                        <div className="text-xs font-medium text-zinc-800 dark:text-zinc-100">
                          {item?.result?.jobMatch?.targetLabel || 'Target Role'}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-zinc-400">
                          {item?.result?.jobMatch?.hasCustomJobDescription
                            ? 'Custom Job Description'
                            : 'Top AI Career Match'}
                        </div>
                      </td>

                      <td className="py-4 px-5 text-right font-mono tabular-nums">
                        <div className="font-semibold text-zinc-900 dark:text-zinc-50">
                          {atsScore}/100
                        </div>
                        {atsDelta !== null && (
                          <div
                            className={`text-xs ${
                              atsDelta > 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : atsDelta < 0
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-zinc-500'
                            }`}
                          >
                            {atsDelta > 0
                              ? `+${atsDelta} pts`
                              : atsDelta < 0
                                ? `${atsDelta} pts`
                                : 'No change'}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-5 text-right font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
                        {item?.result?.jobMatch?.score ?? 0}%
                      </td>

                      <td className="py-4 px-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectScan(item.id)}
                            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                              isActive
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >
                            {isActive ? 'Active' : 'Load'}
                            {!isActive && <ArrowUpRight className="h-3.5 w-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => exportAnalysisAsPdf(item)}
                            title="Export PDF Summary"
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <FileDown className="h-3.5 w-3.5 text-indigo-500" />
                            PDF
                          </button>

                          <button
                            type="button"
                            onClick={() => exportAnalysisAsMarkdown(item)}
                            title="Export Markdown Report"
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            MD
                          </button>

                          <button
                            type="button"
                            onClick={() => exportAnalysisAsJson(item)}
                            title="Export JSON Report"
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-300 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <FileJson className="h-3.5 w-3.5" />
                            JSON
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteScan(item.id)}
                            aria-label={`Delete scan for ${item?.fileName || 'resume'}`}
                            className="inline-flex items-center justify-center rounded-md p-1.5 text-zinc-400 hover:text-red-500 transition-colors duration-150 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
        <Download className="h-3.5 w-3.5" />
        <span>Reports export locally as PDF, Markdown, or JSON directly from your browser session.</span>
      </div>
    </div>
  );
}
