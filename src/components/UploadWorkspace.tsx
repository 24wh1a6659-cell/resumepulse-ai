import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Eraser,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DEMO_RESUME_FILENAME, DEMO_RESUME_TEXT, SAMPLE_JOB_DESCRIPTION } from '../data/demoResume';
import { formatErrorMessage } from '../utils/formatError';

interface UploadWorkspaceProps {
  isAnalyzing: boolean;
  errorMessage: string | null;
  onAnalyze: (file: File, jobDescription: string) => void;
  onClearError: () => void;
}

const PROGRESS_STEPS = [
  'Parsing document layout...',
  'Extracting structured skills & metrics...',
  'Computing ATS & semantic match scores...',
  'Generating career roadmap & STAR rewrites...',
];

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTS = ['.pdf', '.docx', '.txt'];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function MiniPreviewGauge({ score }: { score: number }) {
  const size = 56;
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="relative shrink-0 pointer-events-none" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-zinc-200 dark:stroke-white/10"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          stroke="#10b981"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
          {score}
        </span>
      </div>
    </div>
  );
}

export function UploadWorkspace({
  isAnalyzing,
  errorMessage,
  onAnalyze,
  onClearError,
}: UploadWorkspaceProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isAnalyzing) {
      setActiveStepIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setActiveStepIndex((prev) => (prev < PROGRESS_STEPS.length - 1 ? prev + 1 : prev));
    }, 2200);
    return () => clearInterval(interval);
  }, [isAnalyzing]);

  const validateAndSetFile = (file: File) => {
    onClearError();
    setLocalError(null);
    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      setLocalError('Unsupported file format. Please upload a .pdf, .docx, or .txt resume.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError('File exceeds the 10MB limit. Please choose a smaller file.');
      return;
    }
    if (file.size === 0) {
      setLocalError('The selected file is empty.');
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isAnalyzing) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      validateAndSetFile(dropped);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setLocalError('Please select a resume file or click "Try Demo Resume".');
      return;
    }
    onAnalyze(selectedFile, jobDescription);
  };

  const handleLoadDemoResume = () => {
    onClearError();
    setLocalError(null);
    const demoFile = new File([DEMO_RESUME_TEXT], DEMO_RESUME_FILENAME, {
      type: 'text/plain',
    });
    setSelectedFile(demoFile);
    onAnalyze(demoFile, jobDescription);
  };

  const rawCombinedError = localError || errorMessage;
  const combinedError = rawCombinedError
    ? typeof rawCombinedError === 'string' && rawCombinedError !== '[object Object]'
      ? rawCombinedError
      : formatErrorMessage(rawCombinedError, 'Unable to complete resume analysis.')
    : null;

  return (
    <div className="space-y-6">
      {/* Compact Hero Split & Enhanced Sample Analysis Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.08),transparent_58%)] shadow-xs p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
              <span>ATS Diagnostics</span>
              <span aria-hidden="true">·</span>
              <span>Role Benchmarking</span>
              <span aria-hidden="true">·</span>
              <span>STAR Bullet Upgrades</span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-[26px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-snug [text-wrap:balance]">
              Precision resume intelligence for modern engineering careers
            </h1>

            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
              Drop your PDF, DOCX, or TXT resume below with an optional target job description to uncover ATS gaps, benchmark career roles, upgrade weak bullets, and build a 30-60-90 day roadmap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleLoadDemoResume}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Try Demo Resume
            </button>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              Instant sample scan · No file needed
            </span>
          </div>
        </div>

        {/* Enhanced Sample Output Preview Card */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.07),transparent_58%)] shadow-xs p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-200 dark:border-zinc-800 pb-3.5">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                Sample Analysis Preview
              </div>
              <div className="mt-0.5 text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 truncate">
                Senior Full-Stack AI Engineer
              </div>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="text-right hidden sm:block">
                <div className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  ATS Ready
                </div>
                <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                  Top 12%
                </div>
              </div>
              <MiniPreviewGauge score={88} />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['TypeScript', 'React 19', 'PostgreSQL', 'pgvector'].map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                {kw}
              </span>
            ))}
            {['Kubernetes', 'OpenTelemetry'].map((kw) => (
              <span
                key={kw}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                {kw}
              </span>
            ))}
          </div>

          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 border-l-2 border-l-indigo-500 bg-zinc-50 dark:bg-zinc-950 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                Sample STAR Rewrite
              </span>
              <span className="rounded border border-indigo-500/30 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                Before / After
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-500 line-through truncate">
              Before: Improved API performance and built internal dashboards.
            </p>
            <p className="text-xs text-zinc-800 dark:text-zinc-200 leading-relaxed">
              After: Cut p95 analytics latency by 72% (680ms to 190ms) via Redis caching across 1,400+ users.
            </p>
          </div>
        </div>
      </section>

      {combinedError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/60 px-4 py-3.5 text-sm text-red-800 dark:text-red-200"
        >
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0 break-words space-y-2">
            <p>{combinedError}</p>
            <div className="flex flex-wrap items-center gap-2">
              {combinedError.toLowerCase().includes('reload the page') && (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-red-400/50 dark:border-red-700 bg-white dark:bg-red-900/40 px-2.5 py-1 text-xs font-medium text-red-900 dark:text-red-100 hover:bg-zinc-50 dark:hover:bg-red-900/60 transition-colors duration-150 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Reload Page
                </button>
              )}
              {!localError && selectedFile && !isAnalyzing && (
                <button
                  type="button"
                  onClick={() => onAnalyze(selectedFile, jobDescription)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-red-400/50 dark:border-red-700 bg-white dark:bg-red-900/40 px-2.5 py-1 text-xs font-medium text-red-900 dark:text-red-100 hover:bg-zinc-50 dark:hover:bg-red-900/60 transition-colors duration-150 cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry Scan
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setLocalError(null);
              onClearError();
            }}
            aria-label="Dismiss error"
            className="shrink-0 rounded p-0.5 text-red-700/70 hover:text-red-900 dark:text-red-300/70 dark:hover:text-red-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {isAnalyzing ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8">
          <div className="max-w-lg mx-auto">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
              <div>
                <h2 className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                  Analyzing {selectedFile?.name}
                </h2>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Evaluating document structure, role alignment, and upskilling roadmap
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              {PROGRESS_STEPS.map((step, index) => {
                const isDone = index < activeStepIndex;
                const isCurrent = index === activeStepIndex;
                return (
                  <div
                    key={step}
                    className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 text-sm transition-colors ${
                      isCurrent
                        ? 'border-indigo-500/40 bg-indigo-500/10 text-zinc-900 dark:text-zinc-50 font-medium'
                        : isDone
                          ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-500'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    ) : isCurrent ? (
                      <Loader2 className="h-4 w-4 text-indigo-500 animate-spin shrink-0" />
                    ) : (
                      <span className="h-4 w-4 rounded-full border border-zinc-300 dark:border-zinc-700 shrink-0" />
                    )}
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Resume Document Dropzone */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Resume Document
                </label>
                <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                  Max 10 MB
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`group flex-1 min-h-[196px] flex flex-col items-center justify-center rounded-2xl border border-dashed shadow-xs p-6 text-center cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : selectedFile
                      ? 'border-emerald-500/60 bg-white dark:bg-zinc-900'
                      : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-indigo-500/70 hover:bg-indigo-500/[0.03] dark:hover:bg-indigo-500/[0.05]'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="space-y-2.5 max-w-full">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50 truncate max-w-[280px] mx-auto">
                        {selectedFile.name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-0.5">
                      <span className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        Click to replace file
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-300 group-hover:text-indigo-500 group-hover:border-indigo-500/40 transition-colors">
                      <FileUp className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                        Drop your resume here, or click to browse
                      </p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Native layout parsing &amp; structured skill extraction
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 pt-0.5">
                      {['PDF', 'DOCX', 'TXT'].map((fmt) => (
                        <span
                          key={fmt}
                          className="rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-600 dark:text-zinc-400"
                        >
                          {fmt}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Target Job Description */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="target-jd"
                  className="text-sm font-medium text-zinc-900 dark:text-zinc-100"
                >
                  Target Job Description <span className="text-zinc-500 font-normal">(Optional)</span>
                </label>
                <div className="flex items-center gap-3">
                  {jobDescription.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={() => setJobDescription('')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors duration-150 cursor-pointer"
                    >
                      <Eraser className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setJobDescription(SAMPLE_JOB_DESCRIPTION)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    <ClipboardPaste className="h-3 w-3" />
                    Fill Sample JD
                  </button>
                </div>
              </div>

              <textarea
                id="target-jd"
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste a target job posting here to compute keyword alignment and role-specific match scoring. Leave blank to benchmark against your #1 AI-recommended career role."
                className="flex-1 min-h-[196px] w-full resize-none rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs p-5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 transition-colors duration-150 hover:border-zinc-300 dark:hover:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span>Leave empty for automatic top-role matching</span>
                <span className="font-mono tabular-nums">{jobDescription.length} chars</span>
              </div>
            </div>
          </div>

          {/* Prominent Primary CTA Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs px-5 py-4">
            <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>Reports save automatically to History for version comparison and PDF export.</span>
            </div>

            <button
              type="submit"
              disabled={!selectedFile}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed px-6 py-2.5 text-sm font-medium text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Analyze Resume
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
