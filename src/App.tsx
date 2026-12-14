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
import type { AuthUser } from './types/auth';
import { UploadWorkspace } from './components/UploadWorkspace';
import { OverviewDashboard } from './components/OverviewDashboard';
import { CareerMatchesTab } from './components/CareerMatchesTab';
import { SkillRoadmapTab } from './components/SkillRoadmapTab';
import { InterviewPrepTab } from './components/InterviewPrepTab';
import { HistoryTab } from './components/HistoryTab';
import {
  AuthFallbackBanner,
  type AuthFallbackState,
  HeaderAccountControl,
} from './components/HeaderAccountControl';
import {
  isPopupBlockedError,
  isUserCancelledError,
  signInWithGoogle,
  signOutFromFirebase,
  subscribeToAuthChanges,
} from './lib/firebase';
import {
  exportAnalysisAsJson,
  exportAnalysisAsMarkdown,
  exportAnalysisAsPdf,
} from './utils/exportReport';
import { isValidAnalysisResult, isValidHistoryItem } from './utils/validateAnalysis';
import { formatErrorMessage } from './utils/formatError';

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

function loadInitialHistory(): AnalysisHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(isValidHistoryItem);
      }
    }
  } catch (storageErr: unknown) {
    console.error('Failed to read history from localStorage:', storageErr);
  }
  return [];
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('analyze');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
    } catch (storageErr: unknown) {
      console.error('Failed to read theme preference from localStorage:', storageErr);
    }
    return true;
  });

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authBanner, setAuthBanner] = useState<AuthFallbackState | null>(null);

  const [history, setHistory] = useState<AnalysisHistoryItem[]>(() => loadInitialHistory());
  const [activeScanId, setActiveScanId] = useState<string | null>(() => history[0]?.id ?? null);
  const [showUploader, setShowUploader] = useState<boolean>(() => activeScanId === null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setAuthBanner(null);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? 'dark' : 'light');
    } catch (storageErr: unknown) {
      console.error('Failed to save theme preference to localStorage:', storageErr);
    }
  }, [isDarkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch (storageErr: unknown) {
      console.error('Failed to persist scan history to localStorage:', storageErr);
    }
  }, [history]);

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthBanner(null);
    const startedAt = Date.now();

    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
    } catch (error: unknown) {
      console.error('Google sign-in error:', error);
      const elapsed = Date.now() - startedAt;
      if (isUserCancelledError(error) && elapsed >= 350) {
        return;
      }

      const rawMessage = formatErrorMessage(error, 'Unable to open Google sign-in popup.');

      if (isPopupBlockedError(error) || (isUserCancelledError(error) && elapsed < 350)) {
        setAuthBanner({
          message:
            'Your browser or preview iframe blocked the third-party Google sign-in popup. Open the app in a full browser tab to sign in with Google, or continue instantly with a preview demo account.',
          allowDemoFallback: true,
        });
      } else {
        setAuthBanner({
          message: `Google sign-in could not complete (${rawMessage}). You can retry or continue with a preview demo account.`,
          allowDemoFallback: true,
        });
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleUseDemoAccount = () => {
    setUser({
      uid: 'preview_demo_user',
      displayName: 'Preview Demo User',
      email: 'demo.candidate@gmail.com',
      isDemoFallback: true,
    });
    setAuthBanner(null);
  };

  const handleSignOut = async () => {
    setAuthBanner(null);
    try {
      if (user && !user.isDemoFallback) {
        await signOutFromFirebase();
      }
    } catch (signOutErr: unknown) {
      console.error('Sign-out error:', signOutErr);
    } finally {
      setUser(null);
    }
  };

  const activeScan = history.find((item) => item?.id === activeScanId) ?? null;

  const handleAnalyze = async (file: File, jobDescription: string) => {
    if (isAnalyzing) return;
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
        console.error('Initial /api/analyze request failed, retrying once:', firstNetworkErr);
        await new Promise((resolve) => setTimeout(resolve, 600));
        try {
          response = await postAnalysis();
        } catch (retryNetworkErr: unknown) {
          const detail = formatErrorMessage(
            retryNetworkErr ?? firstNetworkErr,
            'Network connection interrupted'
          );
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
              error?: unknown;
              status?: number;
              analysis?: unknown;
            };
            if (event.type === 'error') {
              const errMsg = formatErrorMessage(
                event.error,
                `Server error (${event.status || 500})`
              );
              throw new Error(errMsg);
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

        let data: { error?: unknown; analysis?: unknown } = {};
        if (rawText) {
          try {
            data = JSON.parse(rawText) as { error?: unknown; analysis?: unknown };
          } catch (parseErr: unknown) {
            console.error('Failed to parse /api/analyze JSON response:', parseErr, rawText.slice(0, 400));
            if (!response.ok) {
              throw new Error(
                `HTTP ${response.status} ${response.statusText || 'Error'}: ${rawText.slice(0, 240)}`
              );
            }
            throw new Error(`Invalid JSON response from server: ${rawText.slice(0, 200)}`);
          }
        }

        if (!response.ok) {
          const errMsg = formatErrorMessage(
            data?.error ?? data,
            `Server error (${response.status} ${response.statusText || ''})`.trim()
          );
          throw new Error(errMsg);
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
      const message = formatErrorMessage(err, 'Unable to complete resume analysis.');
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
      const next = prev.filter((item) => item?.id !== id);
      if (activeScanId === id) {
        const replacement = next[0]?.id ?? null;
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
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs p-8 sm:p-10 text-center max-w-xl mx-auto mt-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
        <Compass className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Upload a resume to unlock {sectionTitle}
      </h2>
      <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
        Run a scan with your PDF, DOCX, or TXT resume—or test instantly with our Demo Resume.
      </p>
      <button
        type="button"
        onClick={handleStartNewScan}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors duration-150 cursor-pointer"
      >
        <FileSearch className="h-4 w-4" />
        Go to Resume Upload
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col lg:flex-row relative z-0">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 z-20">
        <div className="h-14 px-6 flex items-center border-b border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={handleStartNewScan}
            className="text-left font-display text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 hover:text-indigo-600 dark:hover:text-indigo-400"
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
                className={`relative w-full flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-zinc-100 dark:bg-zinc-900 text-zinc-900 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-800'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100/70 dark:hover:bg-zinc-900/60 hover:text-zinc-900 dark:hover:text-zinc-100 border border-transparent'
                }`}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-r-full bg-indigo-500"
                  />
                )}
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-indigo-600 dark:text-indigo-400' : ''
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
          <div className="mx-3 mb-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 p-4 space-y-1">
            <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Active Profile
            </div>
            <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50 truncate">
              {activeScan?.result?.candidateProfile?.fullName || activeScan?.fileName}
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-zinc-600 dark:text-zinc-400 pt-1">
              <span>ATS {activeScan?.result?.atsReadiness?.overallScore ?? 0}/100</span>
              <span className="text-indigo-600 dark:text-indigo-400">
                Match {activeScan?.result?.jobMatch?.score ?? 0}%
              </span>
            </div>
          </div>
        )}

        <div className="px-4 py-3 border-t border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <span>Theme</span>
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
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
      <div className="lg:hidden sticky top-0 z-20 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <div className="h-14 px-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleStartNewScan}
            className="font-display text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            ResumePulse AI
          </button>

          <div className="flex items-center gap-2">
            <HeaderAccountControl
              user={user}
              authReady={authReady}
              isSigningIn={isSigningIn}
              onGoogleSignIn={handleGoogleSignIn}
              onSignOut={handleSignOut}
              compact
            />
            <button
              type="button"
              onClick={() => setIsDarkMode((prev) => !prev)}
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="inline-flex items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 p-2 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
            >
              {isDarkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-500" />
              )}
            </button>
          </div>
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
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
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
      <div className="relative z-0 flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Desktop Top Header */}
        <header className="hidden lg:block sticky top-0 z-20 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <div className="h-14 max-w-7xl mx-auto w-full px-8 flex items-center justify-between gap-6">
            <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400 min-w-0">
              <span>Workspace</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-50 truncate">
                {activeNavLabel}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {activeScan && (
                <>
                  <button
                    type="button"
                    onClick={() => exportAnalysisAsPdf(activeScan)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-indigo-500" />
                    Export PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAnalysisAsMarkdown(activeScan)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Markdown
                  </button>
                  <button
                    type="button"
                    onClick={() => exportAnalysisAsJson(activeScan)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export JSON
                  </button>
                  <span className="h-5 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5" aria-hidden="true" />
                </>
              )}

              <HeaderAccountControl
                user={user}
                authReady={authReady}
                isSigningIn={isSigningIn}
                onGoogleSignIn={handleGoogleSignIn}
                onSignOut={handleSignOut}
              />
            </div>
          </div>
        </header>

        <main className="relative z-0 flex-1 px-4 py-6 sm:px-8 sm:py-8 max-w-7xl w-full mx-auto">
          {authBanner && (
            <AuthFallbackBanner
              banner={authBanner}
              isSigningIn={isSigningIn}
              onRetryPopup={handleGoogleSignIn}
              onUseDemoAccount={handleUseDemoAccount}
              onDismiss={() => setAuthBanner(null)}
            />
          )}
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
                careerMatches={activeScan?.result?.careerMatches ?? []}
                isDarkMode={isDarkMode}
              />
            ) : (
              renderEmptyPrompt('Career Matches')
            ))}

          {activeTab === 'roadmap' &&
            (activeScan ? (
              <SkillRoadmapTab
                key={activeScan.id}
                analysisId={activeScan.id}
                roadmap={activeScan?.result?.upskillingRoadmap ?? []}
                targetLabel={activeScan?.result?.jobMatch?.targetLabel || 'Target Role'}
              />
            ) : (
              renderEmptyPrompt('Skill Roadmap')
            ))}

          {activeTab === 'interview' &&
            (activeScan ? (
              <InterviewPrepTab questions={activeScan?.result?.interviewQuestions ?? []} />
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
