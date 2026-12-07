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
  const baseName = sanitizeFilename(item.result.candidateProfile.fullName || item.fileName);
  const payload = JSON.stringify(item, null, 2);
  triggerDownload(payload, `${baseName}-resumepulse-report.json`, 'application/json');
}

export function exportAnalysisAsMarkdown(item: AnalysisHistoryItem) {
  const { result, fileName, createdAt } = item;
  const baseName = sanitizeFilename(result.candidateProfile.fullName || fileName);

  const lines: string[] = [
    `# ResumePulse AI Analysis Report`,
    ``,
    `- **Candidate:** ${result.candidateProfile.fullName}`,
    `- **Headline:** ${result.candidateProfile.headline}`,
    `- **Experience:** ${result.candidateProfile.yearsOfExperience} yrs (${result.candidateProfile.experienceLevel})`,
    `- **Source File:** ${fileName}`,
    `- **Analyzed At:** ${new Date(createdAt).toLocaleString()}`,
    ``,
    `## Scoring Summary`,
    ``,
    `- **ATS Readiness Score:** ${result.atsReadiness.overallScore}/100 (${result.atsReadiness.verdict})`,
    `  - Section Completeness: ${result.atsReadiness.subScores.sectionCompleteness.score}/100 — ${result.atsReadiness.subScores.sectionCompleteness.feedback}`,
    `  - Action Verbs: ${result.atsReadiness.subScores.actionVerbs.score}/100 — ${result.atsReadiness.subScores.actionVerbs.feedback}`,
    `  - Quantified Impact: ${result.atsReadiness.subScores.quantifiedImpact.score}/100 — ${result.atsReadiness.subScores.quantifiedImpact.feedback}`,
    `  - Formatting & Readability: ${result.atsReadiness.subScores.formattingReadability.score}/100 — ${result.atsReadiness.subScores.formattingReadability.feedback}`,
    `- **Job / Role Match Score:** ${result.jobMatch.score}/100 (${result.jobMatch.targetLabel})`,
    `  - ${result.jobMatch.summary}`,
    ``,
    `### Keywords`,
    `- **Matched:** ${result.jobMatch.matchedKeywords.join(', ') || 'None'}`,
    `- **Missing:** ${result.jobMatch.missingKeywords.join(', ') || 'None'}`,
    ``,
    `## Top 3 Career Role Recommendations`,
    ``,
    ...result.careerMatches.flatMap((role, idx) => [
      `### ${idx + 1}. ${role.roleTitle} — ${role.matchPercentage}% Match`,
      `- **Salary Band:** ${role.salaryBand} · **Outlook:** ${role.growthOutlook}`,
      `- ${role.summary}`,
      `- **Matching Skills:** ${role.matchingSkills.join(', ')}`,
      `- **Missing Skills:** ${role.missingSkills.join(', ')}`,
      ``,
    ]),
    `## 4-Week Upskilling Roadmap`,
    ``,
    ...result.upskillingRoadmap.flatMap((week) => [
      `### Week ${week.weekNumber}: ${week.theme} (${week.estimatedHours} hrs)`,
      `- **Focus:** ${week.focusTags.join(', ')}`,
      ...week.learningTasks.map((t) => `- [ ] ${t}`),
      `- **Mini-Project:** ${week.miniProjectTitle} — ${week.miniProjectDescription} (Deliverable: ${week.deliverable})`,
      ``,
    ]),
    `## STAR-Method Bullet Rewrites`,
    ``,
    ...result.starRewrites.flatMap((itemRewrite, idx) => [
      `### ${idx + 1}. ${itemRewrite.sectionContext} (${itemRewrite.impactFocus})`,
      `- **Original:** ${itemRewrite.originalBullet}`,
      `- **STAR Upgrade:** ${itemRewrite.upgradedBullet}`,
      `- **Rationale:** ${itemRewrite.rationale}`,
      ``,
    ]),
    `## Tailored Mock Interview Questions`,
    ``,
    ...result.interviewQuestions.flatMap((q, idx) => [
      `### Q${idx + 1} [${q.category} · ${q.difficulty}]`,
      `**${q.question}**`,
      `- *Context:* ${q.contextReference}`,
      `- *What They Test:* ${q.howToAnswer.whatTheyTest}`,
      `- *Key Points:* ${q.howToAnswer.keyPoints.join(' | ')}`,
      `- *Pitfall to Avoid:* ${q.howToAnswer.pitfallToAvoid}`,
      ``,
    ]),
  ];

  triggerDownload(lines.join('\n'), `${baseName}-resumepulse-report.md`, 'text/markdown');
}

export function exportAnalysisAsPdf(item: AnalysisHistoryItem) {
  const { result, fileName, createdAt } = item;
  const baseName = sanitizeFilename(result.candidateProfile.fullName || fileName);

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
    const wrapped = doc.splitTextToSize(text, maxWidth) as string[];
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
    `${result.candidateProfile.fullName} · ${result.candidateProfile.headline}`,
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
    `ATS Readiness Score: ${result.atsReadiness.overallScore}/100 (${result.atsReadiness.verdict})   |   ${
      result.jobMatch.hasCustomJobDescription ? 'JD Match' : 'Top Role Match'
    }: ${result.jobMatch.score}/100 (${result.jobMatch.targetLabel})`,
    [30, 41, 59],
    10.5
  );
  addBody(result.jobMatch.summary);

  const subScores = [
    result.atsReadiness.subScores.sectionCompleteness,
    result.atsReadiness.subScores.actionVerbs,
    result.atsReadiness.subScores.quantifiedImpact,
    result.atsReadiness.subScores.formattingReadability,
  ].filter(Boolean);

  subScores.forEach((s) => {
    addBody(`• ${s.label}: ${s.score}/100 — ${s.feedback}`, [63, 63, 70], 9.5);
  });

  // Keywords
  addHeading('02. Keyword Alignment');
  addBody(
    `Matched (${result.jobMatch.matchedKeywords.length}): ${result.jobMatch.matchedKeywords.join(', ') || 'None'}`,
    [4, 120, 87],
    9.5
  );
  addBody(
    `Missing (${result.jobMatch.missingKeywords.length}): ${result.jobMatch.missingKeywords.join(', ') || 'None'}`,
    [180, 83, 9],
    9.5
  );

  // Career Matches
  addHeading('03. Top 3 Career Recommendations');
  result.careerMatches.forEach((role, idx) => {
    addBody(
      `${idx + 1}. ${role.roleTitle} (${role.matchPercentage}% Match · ${role.salaryBand} · ${role.growthOutlook})`,
      [24, 24, 27],
      10
    );
    addBody(role.summary, [63, 63, 70], 9.5);
  });

  // STAR Rewrites
  addHeading('04. STAR-Method Bullet Upgrades');
  result.starRewrites.forEach((rw, idx) => {
    addBody(`${idx + 1}. [${rw.sectionContext}] Original: ${rw.originalBullet}`, [113, 113, 122], 9);
    addBody(`STAR Upgrade: ${rw.upgradedBullet}`, [4, 120, 87], 9.5);
  });

  // 4-Week Roadmap
  addHeading('05. Upskilling Roadmap');
  result.upskillingRoadmap.forEach((wk) => {
    addBody(
      `Week ${wk.weekNumber}: ${wk.theme} (${wk.estimatedHours} hrs) — Mini-Project: ${wk.miniProjectTitle}`,
      [24, 24, 27],
      9.5
    );
    wk.learningTasks.forEach((t) => addBody(`  - ${t}`, [63, 63, 70], 9));
  });

  doc.save(`${baseName}-resumepulse-summary.pdf`);
}
