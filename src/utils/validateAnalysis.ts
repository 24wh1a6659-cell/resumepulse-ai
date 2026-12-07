import type { AnalysisHistoryItem, ResumeAnalysisResult } from '../types/analysis';

export function isValidAnalysisResult(value: unknown): value is ResumeAnalysisResult {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  const ats = v.atsReadiness as Record<string, unknown> | undefined;
  const subScores = ats?.subScores as Record<string, unknown> | undefined;
  const profile = v.candidateProfile as Record<string, unknown> | undefined;
  const jobMatch = v.jobMatch as Record<string, unknown> | undefined;

  return Boolean(
    profile &&
      typeof profile.fullName === 'string' &&
      Array.isArray(profile.categorizedSkills) &&
      ats &&
      typeof ats.overallScore === 'number' &&
      Array.isArray(ats.improvementTips) &&
      subScores &&
      subScores.sectionCompleteness &&
      subScores.actionVerbs &&
      subScores.quantifiedImpact &&
      subScores.formattingReadability &&
      jobMatch &&
      typeof jobMatch.score === 'number' &&
      Array.isArray(jobMatch.matchedKeywords) &&
      Array.isArray(jobMatch.missingKeywords) &&
      Array.isArray(v.careerMatches) &&
      Array.isArray(v.upskillingRoadmap) &&
      Array.isArray(v.starRewrites) &&
      Array.isArray(v.interviewQuestions)
  );
}

export function isValidHistoryItem(value: unknown): value is AnalysisHistoryItem {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    typeof v.createdAt === 'string' &&
    typeof v.fileName === 'string' &&
    isValidAnalysisResult(v.result)
  );
}
