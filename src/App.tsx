import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Compass,
  Download,
  FileSearch,
  History as HistoryIcon,
  Map,
  MessageSquare,
  Moon,
  Sun,
} from 'lucide-react';
import type { AnalysisHistoryItem, ResumeAnalysisResult } from './types/analysis';
import { UploadWorkspace } from './components/UploadWorkspace';
import { OverviewDashboard } from './components/OverviewDashboard';
import { CareerMatchesTab } from './components/CareerMatchesTab';
import { SkillRoadmapTab } from './components/SkillRoadmapTab';
import { InterviewPrepTab } from './components/InterviewPrepTab';
import { HistoryTab } from './components/HistoryTab';
import {
  exportAnalysisAsJson,
  exportAnalysisAsMarkdown,
  exportAnalysisAsPdf,
} from './utils/exportReport';
import { isValidAnalysisResult, isValidHistoryItem } from './utils/validateAnalysis';

type NavTab = 'analyze' | 'careers' | 'roadmap' | 'interview' | 'history';

const HISTORY_STORAGE_KEY = 'resumepulse_history_v1';
const THEME_STORAGE_KEY = 'resumepulse_theme';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'analyze', label: 'Analyze Resume', icon: FileSearch },
  { id: 'careers', label: 'Career Matches', icon: Briefcase },
  { id: 'roadmap', label: 'Skill Roadmap', icon: Map },
  { id: 'interview', label: 'Interview Prep', icon: MessageSquare },
  { id: 'history', label: 'History', icon: HistoryIcon },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('analyze');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
    } catch {
      // Fallback to dark mode
    }
    return true;
  });

  const [history, setHistory] = useState<AnalysisHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed.filter(isValidHistoryItem);
        }
      }
    } catch {
      // Ignore corrupt storage
    }
    return [];
  });

  const [activeScanId, setActiveScanId] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(isValidHistoryItem);
          if (valid.length > 0) {
            return valid[0].id;
          }
        }
      }
    } catch {
      // Ignore
    }
    return null;
  });

  const [showUploader, setShowUploader] = useState<boolean>(() => {
    return activeScanId === null;
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore quota exceeded
    }
  }, [history]);

  const activeScan = history.find((item) => item.id === activeScanId) || null;

  const handleAnalyze = async (file: File, jobDescription: string) => {
    setIsAnalyzing(true);
    setErrorMessage(null);

    const postAnalysis = async () => {
      const formData = new FormData();
      formData.append('resume', file);
      if (jobDescription.trim()) {
        formData.append('jobDescription', jobDescription.trim());
      }
      return fetch('/api/analyze', {
        method: 'POST',
        credentials: 'include',
        redirect: 'manual',
        headers: {
          Accept: 'application/x-ndjson, application/json',
        },
        body: formData,
      });
    };

    const throwHtmlOrProxyError = (status: number, statusText: string, rawText: string) => {
      const lower = rawText.toLowerCase();
      if (
        lower.includes('requeststorageaccess') ||
        lower.includes('auth_flow') ||
        lower.includes('aistudio_auth') ||
        (lower.includes('cache-control') && lower.includes('no-cache, no-store'))
      ) {
        throw new Error(
          'Your preview session expired or browser cookies are blocked for this frame. Reload the page to refresh your session, then try analyzing again.'
        );
      }
      if (lower.includes('starting server') || lower.includes('warmup')) {
        throw new Error(
          'The analysis server is still starting up. Wait a few seconds and click Analyze Resume again.'
        );
      }
      throw new Error(
        `The server returned an HTML page instead of JSON (HTTP ${status} ${statusText || ''}). Reload the page and try again.`.trim()
      );
    };

    try {
      let response: globalThis.Response;
      try {
        response = await postAnalysis();
      } catch (firstNetworkErr: unknown) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        try {
          response = await postAnalysis();
        } catch (retryNetworkErr: unknown) {
          const detail =
            retryNetworkErr instanceof Error
              ? `${retryNetworkErr.name}: ${retryNetworkErr.message}`
              : String(retryNetworkErr || firstNetworkErr);
          throw new Error(
            `Network request to /api/analyze failed (${detail}). Please check your connection or try again in a moment.`
          );
        }
      }

      if (response.type === 'opaqueredirect') {
        throw new Error(
          'Your preview session expired or redirected for authentication. Reload the page to refresh your session, then try analyzing again.'
        );
      }

      let contentType = (response.headers.get('content-type') || '').toLowerCase();

      // If the upstream proxy returned a server-warmup HTML page (502/503/504), wait briefly and retry once.
      if (
        (response.status === 502 || response.status === 503 || response.status === 504) &&
        contentType.includes('text/html')
      ) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        response = await postAnalysis();
        if (response.type === 'opaqueredirect') {
          throw new Error(
            'Your preview session expired or redirected for authentication. Reload the page to refresh your session, then try analyzing again.'
          );
        }
        contentType = (response.headers.get('content-type') || '').toLowerCase();
      }

      let analysisPayload: unknown = null;

      if (contentType.includes('application/x-ndjson') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (value) {
            buffer += decoder.decode(value, { stream: !done });
          } else if (done) {
            buffer += decoder.decode();
          }

          const lines = buffer.split('\n');
          buffer = done ? '' : (lines.pop() ?? '');

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line) continue;
            if (line.startsWith('<')) {
              throwHtmlOrProxyError(response.status, response.statusText, buffer || line);
            }
            const event = JSON.parse(line) as {
              type?: string;
              error?: string;
              status?: number;
              analysis?: unknown;
            };
            if (event.type === 'error') {
              throw new Error(event.error || `Server error (${event.status || 500})`);
            }
            if (event.type === 'result') {
              analysisPayload = event.analysis;
            }
          }

          if (done) break;
        }
      } else {
        const rawText = await response.text();
        if (contentType.includes('text/html') || rawText.trimStart().startsWith('<')) {
          throwHtmlOrProxyError(response.status, response.statusText, rawText);
        }

        let data: { error?: string; analysis?: unknown } = {};
        if (rawText) {
          try {
            data = JSON.parse(rawText) as { error?: string; analysis?: unknown };
          } catch {
            if (!response.ok) {
              throw new Error(
                `HTTP ${response.status} ${response.statusText || 'Error'}: ${rawText.slice(0, 240)}`
              );
            }
            throw new Error(`Invalid JSON response from server: ${rawText.slice(0, 200)}`);
          }
        }

        if (!response.ok) {
          throw new Error(
            data.error || `Server error (${response.status} ${response.statusText || ''})`.trim()
          );
        }

        analysisPayload = data?.analysis;
      }

      if (!isValidAnalysisResult(analysisPayload)) {
        throw new Error('Received an incomplete analysis payload from the server. Please try again.');
      }

      const result = analysisPayload as ResumeAnalysisResult;
      const newEntry: AnalysisHistoryItem = {
        id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
        fileName: file.name,
        fileSizeBytes: file.size,
        jobDescriptionSnippet: jobDescription.trim().slice(0, 140),
        result,
      };

      setHistory((prev) => [newEntry, ...prev].slice(0, 20));
      setActiveScanId(newEntry.id);
      setShowUploader(false);
      setActiveTab('analyze');
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : typeof err === 'string'
            ? err
            : 'Unable to complete resume analysis.';
      setErrorMessage(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSelectScan = (id: string) => {
    setActiveScanId(id);
    setShowUploader(false);
    setActiveTab('analyze');
  };

  const handleDeleteScan = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeScanId === id) {
        const replacement = next[0]?.id || null;
        setActiveScanId(replacement);
        if (!replacement) {
          setShowUploader(true);
        }
      }
      return next;
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    setActiveScanId(null);
    setShowUploader(true);
  };

  const handleStartNewScan = () => {
    setErrorMessage(null);
    setShowUploader(true);
    setActiveTab('analyze');
  };

  const activeNavLabel = NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'Analyze Resume';

  const renderEmptyPrompt = (sectionTitle: string) => (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center max-w-xl mx-auto mt-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
        <Compass className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Upload a resume to unlock {sectionTitle}
      </h2>
      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
        Run a scan with your PDF, DOCX, or TXT resume—or test instantly with our Demo Resume.
      </p>
      <button
        type="button"
        onClick={handleStartNewScan}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
      >
        Go to Resume Upload
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col lg:flex-row relative">
      {/* Subtle atmospheric radial gradient canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.08),transparent_48%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.05),transparent_45%)]"
      />

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-md z-10">
        <div className="h-14 px-6 flex items-center border-b border-zinc-200/80 dark:border-white/10">
          <button
            type="button"
            onClick={handleStartNewScan}
            className="text-left font-display text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            ResumePulse AI
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id === 'analyze' && !activeScan) {
                    setShowUploader(true);
                  }
                }}
                className={`relative w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-zinc-900/[0.05] dark:bg-white/[0.06] text-zinc-900 dark:text-zinc-100 border border-zinc-200/80 dark:border-white/10'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-900/[0.03] dark:hover:bg-white/[0.03] hover:text-zinc-900 dark:hover:text-zinc-200 border border-transparent'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-indigo-500"
                  />
                )}
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-indigo-500 dark:text-indigo-400' : ''
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'history' && history.length > 0 && (
                  <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    {history.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {activeScan && (
          <div className="mx-3 mb-3 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-zinc-50/80 dark:bg-white/[0.02] p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Active Profile
            </div>
            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {activeScan.result.candidateProfile.fullName}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-400 pt-1">
              <span>ATS {activeScan.result.atsReadiness.overallScore}/100</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                Match {activeScan.result.jobMatch.score}%
              </span>
            </div>
          </div>
        )}

        <div className="px-4 py-3 border-t border-zinc-200/80 dark:border-white/10">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>Theme</span>
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            >
              {isDarkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar & Scrollable Tab Nav */}
      <div className="lg:hidden sticky top-0 z-20 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur">
        <div className="h-14 px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleStartNewScan}
            className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0"
          >
            ResumePulse AI
          </button>

          <button
            type="button"
            onClick={() => setIsDarkMode((prev) => !prev)}
            aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 p-2 text-zinc-700 dark:text-zinc-300"
          >
            {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
          </button>
        </div>

        <nav
          className="flex items-center gap-1 overflow-x-auto px-3 pb-2.5 no-scrollbar"
          aria-label="Mobile Navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 relative z-10">
        {/* Desktop Top Header */}
        <header className="hidden lg:flex h-14 items-center justify-between gap-8 px-8 border-b border-zinc-200/80 dark:border-white/10 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md">
          <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 min-w-0">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
              {activeNavLabel}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {activeScan && (
              <>
                <button
                  type="button"
                  onClick={() => exportAnalysisAsPdf(activeScan)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-500" />
                  Export PDF
                </button>
                <button
                  type="button"
                  onClick={() => exportAnalysisAsMarkdown(activeScan)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Markdown
                </button>
                <button
                  type="button"
                  onClick={() => exportAnalysisAsJson(activeScan)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export JSON
                </button>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-8 sm:py-6 max-w-[1240px] w-full mx-auto">
          {activeTab === 'analyze' && (
            <>
              {showUploader || !activeScan ? (
                <UploadWorkspace
                  isAnalyzing={isAnalyzing}
                  errorMessage={errorMessage}
                  onAnalyze={handleAnalyze}
                  onClearError={() => setErrorMessage(null)}
                />
              ) : (
                <OverviewDashboard
                  analysis={activeScan.result}
                  fileName={activeScan.fileName}
                  onStartNewScan={handleStartNewScan}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onExportPdf={() => exportAnalysisAsPdf(activeScan)}
                  onExportMarkdown={() => exportAnalysisAsMarkdown(activeScan)}
                  onExportJson={() => exportAnalysisAsJson(activeScan)}
                />
              )}
            </>
          )}

          {activeTab === 'careers' &&
            (activeScan ? (
              <CareerMatchesTab
                careerMatches={activeScan.result.careerMatches}
                isDarkMode={isDarkMode}
              />
            ) : (
              renderEmptyPrompt('Career Matches')
            ))}

          {activeTab === 'roadmap' &&
            (activeScan ? (
              <SkillRoadmapTab
                analysisId={activeScan.id}
                roadmap={activeScan.result.upskillingRoadmap}
                targetLabel={activeScan.result.jobMatch.targetLabel}
              />
            ) : (
              renderEmptyPrompt('Skill Roadmap')
            ))}

          {activeTab === 'interview' &&
            (activeScan ? (
              <InterviewPrepTab questions={activeScan.result.interviewQuestions} />
            ) : (
              renderEmptyPrompt('Interview Prep')
            ))}

          {activeTab === 'history' && (
            <HistoryTab
              history={history}
              activeScanId={activeScanId}
              onSelectScan={handleSelectScan}
              onDeleteScan={handleDeleteScan}
              onClearHistory={handleClearHistory}
              onGoToAnalyze={handleStartNewScan}
            />
          )}
        </main>
      </div>
    </div>
  );
}
