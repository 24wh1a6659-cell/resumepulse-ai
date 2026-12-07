import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FilePlus2,
  GraduationCap,
  MapPin,
  User,
} from 'lucide-react';
import type { ResumeAnalysisResult } from '../types/analysis';
import { CircularGauge } from './CircularGauge';

interface OverviewDashboardProps {
  analysis: ResumeAnalysisResult;
  fileName: string;
  onStartNewScan: () => void;
  onNavigateTab: (tab: 'careers' | 'roadmap' | 'interview') => void;
  onExportPdf?: () => void;
  onExportMarkdown?: () => void;
  onExportJson?: () => void;
}

export function OverviewDashboard({
  analysis,
  fileName,
  onStartNewScan,
  onNavigateTab,
  onExportPdf,
  onExportMarkdown,
  onExportJson,
}: OverviewDashboardProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyRewrite = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  if (
    !analysis ||
    !analysis.atsReadiness ||
    !analysis.atsReadiness.subScores ||
    !analysis.jobMatch ||
    !analysis.candidateProfile
  ) {
    return (
      <div className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 p-10 text-center max-w-xl mx-auto mt-8">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Analysis data unavailable
        </h2>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          This saved scan could not be loaded cleanly. Start a fresh resume scan to generate a new report.
        </p>
        <button
          type="button"
          onClick={onStartNewScan}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
        >
          New Resume Scan
        </button>
      </div>
    );
  }

  const {
    atsReadiness,
    jobMatch,
    candidateProfile,
    starRewrites = [],
    careerMatches = [],
    upskillingRoadmap = [],
  } = analysis;

  const subScoreList = [
    atsReadiness.subScores.sectionCompleteness,
    atsReadiness.subScores.actionVerbs,
    atsReadiness.subScores.quantifiedImpact,
    atsReadiness.subScores.formattingReadability,
  ].filter(Boolean);

  const topRole = careerMatches[0];
  const totalStudyHours = upskillingRoadmap.reduce((sum, w) => sum + (w.estimatedHours || 0), 0);
  const matchedKeywords = jobMatch.matchedKeywords ?? [];
  const missingKeywords = jobMatch.missingKeywords ?? [];
  const improvementTips = atsReadiness.improvementTips ?? [];
  const categorizedSkills = candidateProfile.categorizedSkills ?? [];

  return (
    <div className="space-y-8">
      {/* Header summary strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span>{fileName}</span>
            <span aria-hidden="true">·</span>
            <span>{candidateProfile.experienceLevel}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{candidateProfile.yearsOfExperience} yrs experience</span>
          </div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {candidateProfile.fullName} — Analysis Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/75 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-indigo-500" />
              PDF
            </button>
          )}
          {onExportMarkdown && (
            <button
              type="button"
              onClick={onExportMarkdown}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/75 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              MD
            </button>
          )}
          {onExportJson && (
            <button
              type="button"
              onClick={onExportJson}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/75 px-3 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
          )}
          <button
            type="button"
            onClick={onStartNewScan}
            className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900/75 backdrop-blur-sm px-4 py-2 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="h-4 w-4 text-indigo-500" />
            New Resume Scan
          </button>
        </div>
      </div>

      {/* Compact 4-Metric Executive Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 px-5 py-4">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">ATS Readiness</div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {atsReadiness.overallScore}
              <span className="text-sm font-normal text-zinc-500">/100</span>
            </span>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 truncate">
              {atsReadiness.verdict}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 px-5 py-4">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {jobMatch.hasCustomJobDescription ? 'JD Match Score' : 'Top Role Match'}
          </div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
              {jobMatch.score}%
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[140px]">
              {jobMatch.targetLabel}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 px-5 py-4">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Best Career Fit</div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {topRole ? topRole.roleTitle : jobMatch.targetLabel}
            </span>
            {topRole && (
              <span className="font-mono text-xs font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 shrink-0">
                {topRole.matchPercentage}%
              </span>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 px-5 py-4">
          <div className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Upskilling Plan</div>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {totalStudyHours}
              <span className="text-sm font-normal text-zinc-500"> hrs</span>
            </span>
            <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
              {upskillingRoadmap.length} weeks
            </span>
          </div>
        </div>
      </div>

      {/* Dual Scoring Dashboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* ATS Readiness Card */}
        <section className="xl:col-span-6 rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 p-6 flex flex-col justify-between gap-6">
          <CircularGauge
            score={atsReadiness.overallScore}
            label="ATS Readiness Score"
            subtitle={atsReadiness.verdict}
            accent={atsReadiness.overallScore >= 75 ? 'emerald' : atsReadiness.overallScore >= 55 ? 'indigo' : 'amber'}
          />

          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-5 space-y-4">
            <h4 className="text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
              Sub-Score Breakdown
            </h4>
            <div className="space-y-3.5">
              {subScoreList.map((sub) => {
                const barColor =
                  sub.score >= 80
                    ? 'bg-emerald-500'
                    : sub.score >= 60
                      ? 'bg-indigo-500'
                      : 'bg-amber-500';
                return (
                  <div key={sub.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">{sub.label}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-zinc-700 dark:text-zinc-300">
                        {sub.score}/100
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${Math.max(0, Math.min(100, sub.score))}%` }}
                      />
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{sub.feedback}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-5">
            <h4 className="text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400 mb-3">
              Actionable ATS Improvements
            </h4>
            <ul className="space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
              {improvementTips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-indigo-500 mt-0.5 tabular-nums">
                    0{i + 1}.
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Job / Role Match Card + Keywords */}
        <section className="xl:col-span-6 rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <CircularGauge
              score={jobMatch.score}
              label="Job / Role Match Score"
              subtitle={
                jobMatch.hasCustomJobDescription
                  ? `Measured against target JD: ${jobMatch.targetLabel}`
                  : `Measured against #1 recommended role: ${jobMatch.targetLabel}`
              }
              accent={jobMatch.score >= 75 ? 'emerald' : 'indigo'}
            />
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed border-t border-zinc-200 dark:border-zinc-800 pt-4">
              {jobMatch.summary}
            </p>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-5 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Matched Keywords ({matchedKeywords.length})
                </h4>
              </div>
              {matchedKeywords.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      <Check className="h-3 w-3 shrink-0" />
                      {kw}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No exact keyword matches identified.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Missing Keywords ({missingKeywords.length})
                </h4>
              </div>
              {missingKeywords.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {missingKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 dark:text-amber-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  No critical missing keywords flagged.
                </p>
              )}
            </div>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigateTab('careers')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Explore Top 3 Career Matches & Radar
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('roadmap')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-indigo-500 cursor-pointer"
            >
              View 4-Week Roadmap
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </div>

      {/* Candidate Profile Summary Card */}
      <section className="rounded-2xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md transition-colors duration-200 hover:border-zinc-300 dark:hover:border-white/20 p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
              <User className="h-4 w-4" />
              <span>Candidate Profile</span>
            </div>
            <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              {candidateProfile.headline}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 max-w-3xl">
              {candidateProfile.locationOrSummary}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2 text-xs text-zinc-600 dark:text-zinc-400 shrink-0">
            <div className="inline-flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-zinc-400 shrink-0" />
              <span>{candidateProfile.educationSummary}</span>
            </div>
            <div className="inline-flex items-center gap-2">
              <MapPin className="h-4 w-4 text-zinc-400 shrink-0" />
              <span className="font-mono tabular-nums">
                {candidateProfile.yearsOfExperience} yrs · {candidateProfile.experienceLevel}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {categorizedSkills.map((group) => (
            <div key={group.category} className="space-y-2.5">
              <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                {group.category}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(group.skills ?? []).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-md border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 dark:bg-zinc-800/70 px-2.5 py-1 text-xs text-zinc-800 dark:text-zinc-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* STAR-Method Bullet Point Impact Improver */}
      <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              STAR-Method Bullet Point Impact Improver
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Weak or unquantified resume bullets upgraded into Action + Context + Quantified Result statements.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            {starRewrites.length} bullets upgraded
          </span>
        </div>

        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {starRewrites.map((item, idx) => {
            const rewriteId = item.id || String(idx);
            const isCopied = copiedId === rewriteId;
            return (
              <div key={rewriteId} className="py-5 first:pt-0 last:pb-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono font-semibold text-indigo-500 tabular-nums">
                      0{idx + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      {item.sectionContext}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.impactFocus}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleCopyRewrite(rewriteId, item.upgradedBullet)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isCopied
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700'
                    }`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Rewrite
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-lg bg-zinc-50 dark:bg-zinc-950/60 p-4 border border-zinc-200 dark:border-zinc-800">
                    <div className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
                      Original Bullet
                    </div>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {item.originalBullet}
                    </p>
                  </div>

                  <div className="rounded-lg bg-emerald-500/5 p-4 border border-emerald-500/30">
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                      STAR-Upgraded Rewrite
                    </div>
                    <p className="text-sm text-zinc-900 dark:text-zinc-100 font-medium leading-relaxed">
                      {item.upgradedBullet}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">Why it works:</span>{' '}
                  {item.rationale}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
