import { jsPDF } from 'jspdf';
import type { AnalysisHistoryItem } from '../types/analysis';

function triggerDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function sanitizeFilename(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'resume-analysis';
}

export function exportAnalysisAsJson(item: AnalysisHistoryItem) {
  const baseName = sanitizeFilename(item?.result?.candidateProfile?.fullName || item?.fileName || 'resume');
  const payload = JSON.stringify(item, null, 2);
  triggerDownload(payload, `${baseName}-resumepulse-report.json`, 'application/json');
}

export function exportAnalysisAsMarkdown(item: AnalysisHistoryItem) {
  const result = item?.result;
  const fileName = item?.fileName || 'resume';
  const createdAt = item?.createdAt || new Date().toISOString();
  const profile = result?.candidateProfile;
  const ats = result?.atsReadiness;
  const subScores = ats?.subScores;
  const jobMatch = result?.jobMatch;
  const baseName = sanitizeFilename(profile?.fullName || fileName);

  const lines: string[] = [
    `# ResumePulse AI Analysis Report`,
    ``,
    `- **Candidate:** ${profile?.fullName || 'Candidate'}`,
    `- **Headline:** ${profile?.headline || 'Resume Profile'}`,
    `- **Experience:** ${profile?.yearsOfExperience ?? 0} yrs (${profile?.experienceLevel || 'Unspecified'})`,
    `- **Source File:** ${fileName}`,
    `- **Analyzed At:** ${new Date(createdAt).toLocaleString()}`,
    ``,
    `## Scoring Summary`,
    ``,
    `- **ATS Readiness Score:** ${ats?.overallScore ?? 0}/100 (${ats?.verdict || 'Evaluated'})`,
    `  - Section Completeness: ${subScores?.sectionCompleteness?.score ?? 0}/100 — ${subScores?.sectionCompleteness?.feedback || ''}`,
    `  - Action Verbs: ${subScores?.actionVerbs?.score ?? 0}/100 — ${subScores?.actionVerbs?.feedback || ''}`,
    `  - Quantified Impact: ${subScores?.quantifiedImpact?.score ?? 0}/100 — ${subScores?.quantifiedImpact?.feedback || ''}`,
    `  - Formatting & Readability: ${subScores?.formattingReadability?.score ?? 0}/100 — ${subScores?.formattingReadability?.feedback || ''}`,
    `- **Job / Role Match Score:** ${jobMatch?.score ?? 0}/100 (${jobMatch?.targetLabel || 'Target Role'})`,
    `  - ${jobMatch?.summary || ''}`,
    ``,
    `### Keywords`,
    `- **Matched:** ${(jobMatch?.matchedKeywords ?? []).join(', ') || 'None'}`,
    `- **Missing:** ${(jobMatch?.missingKeywords ?? []).join(', ') || 'None'}`,
    ``,
    `## Top 3 Career Role Recommendations`,
    ``,
    ...(result?.careerMatches ?? []).flatMap((role, idx) => [
      `### ${idx + 1}. ${role?.roleTitle || 'Role'} — ${role?.matchPercentage ?? 0}% Match`,
      `- **Salary Band:** ${role?.salaryBand || 'N/A'} · **Outlook:** ${role?.growthOutlook || 'N/A'}`,
      `- ${role?.summary || ''}`,
      `- **Matching Skills:** ${(role?.matchingSkills ?? []).join(', ')}`,
      `- **Missing Skills:** ${(role?.missingSkills ?? []).join(', ')}`,
      ``,
    ]),
    `## 4-Week Upskilling Roadmap`,
    ``,
    ...(result?.upskillingRoadmap ?? []).flatMap((week) => [
      `### Week ${week?.weekNumber ?? 1}: ${week?.theme || 'Focus'} (${week?.estimatedHours ?? 0} hrs)`,
      `- **Focus:** ${(week?.focusTags ?? []).join(', ')}`,
      ...(week?.learningTasks ?? []).map((t) => `- [ ] ${t}`),
      `- **Mini-Project:** ${week?.miniProjectTitle || 'Project'} — ${week?.miniProjectDescription || ''} (Deliverable: ${week?.deliverable || 'Repository'})`,
      ``,
    ]),
    `## STAR-Method Bullet Rewrites`,
    ``,
    ...(result?.starRewrites ?? []).flatMap((itemRewrite, idx) => [
      `### ${idx + 1}. ${itemRewrite?.sectionContext || 'Experience'} (${itemRewrite?.impactFocus || 'Impact'})`,
      `- **Original:** ${itemRewrite?.originalBullet || ''}`,
      `- **STAR Upgrade:** ${itemRewrite?.upgradedBullet || ''}`,
      `- **Rationale:** ${itemRewrite?.rationale || ''}`,
      ``,
    ]),
    `## Tailored Mock Interview Questions`,
    ``,
    ...(result?.interviewQuestions ?? []).flatMap((q, idx) => [
      `### Q${idx + 1} [${q?.category || 'Technical'} · ${q?.difficulty || 'Intermediate'}]`,
      `**${q?.question || ''}**`,
      `- *Context:* ${q?.contextReference || ''}`,
      `- *What They Test:* ${q?.howToAnswer?.whatTheyTest || ''}`,
      `- *Key Points:* ${(q?.howToAnswer?.keyPoints ?? []).join(' | ')}`,
      `- *Pitfall to Avoid:* ${q?.howToAnswer?.pitfallToAvoid || ''}`,
      ``,
    ]),
  ];

  triggerDownload(lines.join('\n'), `${baseName}-resumepulse-report.md`, 'text/markdown');
}

export function exportAnalysisAsPdf(item: AnalysisHistoryItem) {
  const result = item?.result;
  const fileName = item?.fileName || 'resume';
  const createdAt = item?.createdAt || new Date().toISOString();
  const profile = result?.candidateProfile;
  const ats = result?.atsReadiness;
  const jobMatch = result?.jobMatch;
  const baseName = sanitizeFilename(profile?.fullName || fileName);

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 50;
    }
  };

  const addHeading = (text: string, size = 13) => {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.setTextColor(24, 24, 27);
    doc.text(text, margin, y);
    y += size + 8;
  };

  const addBody = (text: string, color: [number, number, number] = [63, 63, 70], size = 10) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const wrapped = doc.splitTextToSize(text || '', maxWidth) as string[];
    for (const line of wrapped) {
      ensureSpace(15);
      doc.text(line, margin, y);
      y += 14;
    }
    y += 4;
  };

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('ResumePulse AI — Executive Summary', margin, 36);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${profile?.fullName || 'Candidate'} · ${profile?.headline || 'Resume Profile'}`,
    margin,
    56
  );
  doc.text(
    `Source: ${fileName} · Generated ${new Date(createdAt).toLocaleDateString()}`,
    margin,
    72
  );

  y = 116;

  // Scores Overview
  addHeading('01. Scoring Summary');
  addBody(
    `ATS Readiness Score: ${ats?.overallScore ?? 0}/100 (${ats?.verdict || 'Evaluated'})   |   ${
      jobMatch?.hasCustomJobDescription ? 'JD Match' : 'Top Role Match'
    }: ${jobMatch?.score ?? 0}/100 (${jobMatch?.targetLabel || 'Target Role'})`,
    [30, 41, 59],
    10.5
  );
  addBody(jobMatch?.summary || '');

  const subScores = [
    ats?.subScores?.sectionCompleteness,
    ats?.subScores?.actionVerbs,
    ats?.subScores?.quantifiedImpact,
    ats?.subScores?.formattingReadability,
  ].filter(Boolean);

  subScores.forEach((s) => {
    if (s) {
      addBody(`• ${s.label}: ${s.score}/100 — ${s.feedback}`, [63, 63, 70], 9.5);
    }
  });

  // Keywords
  const matched = jobMatch?.matchedKeywords ?? [];
  const missing = jobMatch?.missingKeywords ?? [];
  addHeading('02. Keyword Alignment');
  addBody(
    `Matched (${matched.length}): ${matched.join(', ') || 'None'}`,
    [4, 120, 87],
    9.5
  );
  addBody(
    `Missing (${missing.length}): ${missing.join(', ') || 'None'}`,
    [180, 83, 9],
    9.5
  );

  // Career Matches
  addHeading('03. Top 3 Career Recommendations');
  (result?.careerMatches ?? []).forEach((role, idx) => {
    addBody(
      `${idx + 1}. ${role?.roleTitle || 'Role'} (${role?.matchPercentage ?? 0}% Match · ${role?.salaryBand || 'N/A'} · ${role?.growthOutlook || 'N/A'})`,
      [24, 24, 27],
      10
    );
    addBody(role?.summary || '', [63, 63, 70], 9.5);
  });

  // STAR Rewrites
  addHeading('04. STAR-Method Bullet Upgrades');
  (result?.starRewrites ?? []).forEach((rw, idx) => {
    addBody(`${idx + 1}. [${rw?.sectionContext || 'Experience'}] Original: ${rw?.originalBullet || ''}`, [113, 113, 122], 9);
    addBody(`STAR Upgrade: ${rw?.upgradedBullet || ''}`, [4, 120, 87], 9.5);
  });

  // 4-Week Roadmap
  addHeading('05. Upskilling Roadmap');
  (result?.upskillingRoadmap ?? []).forEach((wk) => {
    addBody(
      `Week ${wk?.weekNumber ?? 1}: ${wk?.theme || 'Focus'} (${wk?.estimatedHours ?? 0} hrs) — Mini-Project: ${wk?.miniProjectTitle || 'Project'}`,
      [24, 24, 27],
      9.5
    );
    (wk?.learningTasks ?? []).forEach((t) => addBody(`  - ${t}`, [63, 63, 70], 9));
  });

  doc.save(`${baseName}-resumepulse-summary.pdf`);
}
