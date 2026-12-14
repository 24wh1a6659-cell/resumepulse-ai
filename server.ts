import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import multer from 'multer';
import mammoth from 'mammoth';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Schema } from '@google/genai';
import type { ResumeAnalysisResult } from './src/types/analysis.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'application/octet-stream', // fallback when browser omits mime on some OS
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
});

const skillDimensionsSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    frontendUi: { type: Type.NUMBER, description: 'Score 0-100 for Frontend & UI skills.' },
    backendApis: { type: Type.NUMBER, description: 'Score 0-100 for Backend & APIs skills.' },
    dataMl: { type: Type.NUMBER, description: 'Score 0-100 for Data & ML skills.' },
    cloudDevops: { type: Type.NUMBER, description: 'Score 0-100 for Cloud & DevOps skills.' },
    systemDesign: { type: Type.NUMBER, description: 'Score 0-100 for System Design skills.' },
    productLeadership: { type: Type.NUMBER, description: 'Score 0-100 for Product & Leadership skills.' },
  },
  required: ['frontendUi', 'backendApis', 'dataMl', 'cloudDevops', 'systemDesign', 'productLeadership'],
};

const subScoreSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    label: { type: Type.STRING },
    score: { type: Type.NUMBER, description: 'Score between 0 and 100.' },
    feedback: { type: Type.STRING, description: 'Concise 1-sentence diagnostic feedback.' },
  },
  required: ['label', 'score', 'feedback'],
};

const analysisResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    candidateProfile: {
      type: Type.OBJECT,
      properties: {
        fullName: { type: Type.STRING },
        headline: { type: Type.STRING, description: 'Concise professional title/headline.' },
        yearsOfExperience: { type: Type.NUMBER, description: 'Estimated total years of professional experience.' },
        experienceLevel: { type: Type.STRING, description: 'e.g., Junior, Mid-Level, Senior, Staff' },
        locationOrSummary: { type: Type.STRING, description: 'Location or brief 1-2 sentence career summary.' },
        educationSummary: { type: Type.STRING, description: 'Highest degree / institution / certifications summary.' },
        categorizedSkills: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING, description: 'e.g., Languages & Frameworks, Cloud & DevOps, AI & Data, Architecture & Tooling' },
              skills: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['category', 'skills'],
          },
        },
      },
      required: ['fullName', 'headline', 'yearsOfExperience', 'experienceLevel', 'locationOrSummary', 'educationSummary', 'categorizedSkills'],
    },
    atsReadiness: {
      type: Type.OBJECT,
      properties: {
        overallScore: { type: Type.NUMBER, description: 'ATS Readiness Score 0-100.' },
        verdict: { type: Type.STRING, description: 'Short 2-4 word readiness rating, e.g., Strong ATS Fit, Needs Quantification' },
        subScores: {
          type: Type.OBJECT,
          properties: {
            sectionCompleteness: subScoreSchema,
            actionVerbs: subScoreSchema,
            quantifiedImpact: subScoreSchema,
            formattingReadability: subScoreSchema,
          },
          required: ['sectionCompleteness', 'actionVerbs', 'quantifiedImpact', 'formattingReadability'],
        },
        improvementTips: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3 to 5 concrete, high-impact ATS improvement tips.',
        },
      },
      required: ['overallScore', 'verdict', 'subScores', 'improvementTips'],
    },
    jobMatch: {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.NUMBER, description: 'Job or #1 Recommended Role Match Score 0-100.' },
        targetLabel: { type: Type.STRING, description: 'Name of target JD role or the #1 recommended role if no JD was provided.' },
        summary: { type: Type.STRING, description: '2-sentence alignment analysis.' },
        matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: '8-15 relevant keywords found in resume.' },
        missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING }, description: '5-10 critical missing keywords for the target role/JD.' },
      },
      required: ['score', 'targetLabel', 'summary', 'matchedKeywords', 'missingKeywords'],
    },
    careerMatches: {
      type: Type.ARRAY,
      description: 'Exactly 3 ranked best-fit career role recommendations.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          roleTitle: { type: Type.STRING },
          matchPercentage: { type: Type.NUMBER },
          salaryBand: { type: Type.STRING, description: 'Realistic US compensation range, e.g. $145,000 - $185,000' },
          growthOutlook: { type: Type.STRING, description: 'e.g., High Demand (+22% YoY)' },
          summary: { type: Type.STRING },
          matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          candidateDimensions: skillDimensionsSchema,
          benchmarkDimensions: skillDimensionsSchema,
        },
        required: [
          'id',
          'roleTitle',
          'matchPercentage',
          'salaryBand',
          'growthOutlook',
          'summary',
          'matchingSkills',
          'missingSkills',
          'candidateDimensions',
          'benchmarkDimensions',
        ],
      },
    },
    upskillingRoadmap: {
      type: Type.ARRAY,
      description: 'Structured 4-week personalized learning and portfolio roadmap.',
      items: {
        type: Type.OBJECT,
        properties: {
          weekNumber: { type: Type.NUMBER },
          theme: { type: Type.STRING },
          focusTags: { type: Type.ARRAY, items: { type: Type.STRING } },
          estimatedHours: { type: Type.NUMBER },
          learningTasks: { type: Type.ARRAY, items: { type: Type.STRING } },
          miniProjectTitle: { type: Type.STRING },
          miniProjectDescription: { type: Type.STRING },
          deliverable: { type: Type.STRING },
        },
        required: [
          'weekNumber',
          'theme',
          'focusTags',
          'estimatedHours',
          'learningTasks',
          'miniProjectTitle',
          'miniProjectDescription',
          'deliverable',
        ],
      },
    },
    starRewrites: {
      type: Type.ARRAY,
      description: '3 to 5 weak bullet points from the uploaded resume upgraded using the STAR method.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          sectionContext: { type: Type.STRING, description: 'Role or project name where this bullet originated.' },
          originalBullet: { type: Type.STRING, description: 'Exact or closely quoted weak bullet point from the resume.' },
          upgradedBullet: { type: Type.STRING, description: 'STAR-method rewrite with strong action verb, context, and quantified impact.' },
          rationale: { type: Type.STRING, description: 'Why this upgrade improves recruiter and ATS scoring.' },
          impactFocus: { type: Type.STRING, description: 'Short label like Latency Optimization, Revenue Attribution, or Reliability.' },
        },
        required: ['id', 'sectionContext', 'originalBullet', 'upgradedBullet', 'rationale', 'impactFocus'],
      },
    },
    interviewQuestions: {
      type: Type.ARRAY,
      description: 'Exactly 5 targeted interview questions grounded in candidate projects and skill gaps.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description: 'Must be one of: Technical, Project Deep-Dive, System Design, Gap Assessment, Behavioral',
          },
          difficulty: {
            type: Type.STRING,
            description: 'Must be one of: Foundational, Intermediate, Senior / Deep',
          },
          question: { type: Type.STRING },
          contextReference: { type: Type.STRING, description: 'Which project, role, or skill gap from the resume triggered this question.' },
          howToAnswer: {
            type: Type.OBJECT,
            properties: {
              keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
              whatTheyTest: { type: Type.STRING },
              pitfallToAvoid: { type: Type.STRING },
            },
            required: ['keyPoints', 'whatTheyTest', 'pitfallToAvoid'],
          },
        },
        required: ['id', 'category', 'difficulty', 'question', 'contextReference', 'howToAnswer'],
      },
    },
  },
  required: [
    'candidateProfile',
    'atsReadiness',
    'jobMatch',
    'careerMatches',
    'upskillingRoadmap',
    'starRewrites',
    'interviewQuestions',
  ],
};

function unwrapServerMessage(value: unknown, depth = 0): string | null {
  if (depth > 3 || value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '[object Object]') return null;
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed) as unknown;
        const inner = unwrapServerMessage(parsed, depth + 1);
        if (inner) return inner;
      } catch {
        // Keep string as-is
      }
    }
    return trimmed;
  }
  if (typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    if (typeof rec.message === 'string' && rec.message.trim() && rec.message !== '[object Object]') {
      return rec.message.trim();
    }
    if ('error' in rec && rec.error !== undefined) {
      const nested = unwrapServerMessage(rec.error, depth + 1);
      if (nested) return nested;
    }
  }
  return null;
}

function extractServerErrorMessage(err: unknown, fallback = 'Unexpected server error.'): string {
  console.error('ResumePulse server error:', err);
  if (err instanceof Error) {
    const msg = unwrapServerMessage(err.message);
    if (msg) {
      return msg;
    }
    if ('cause' in err && err.cause !== undefined) {
      return extractServerErrorMessage(err.cause, fallback);
    }
    return fallback;
  }
  if (typeof err === 'string') {
    return unwrapServerMessage(err) || fallback;
  }
  if (err !== null && err !== undefined) {
    const nested = unwrapServerMessage(err);
    if (nested) return nested;
    try {
      const serialized = JSON.stringify(err);
      if (serialized && serialized !== '{}' && serialized !== 'null') {
        return serialized;
      }
    } catch {
      // Ignore circular serialization errors
    }
  }
  return fallback;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.API_KEY ||
    process.env.CUSTOM_GEMINI_API_KEY
  )?.trim();
  if (
    !apiKey ||
    apiKey === 'MY_GEMINI_API_KEY' ||
    apiKey === 'MY_CUSTOM_GEMINI_API_KEY'
  ) {
    throw new Error('Missing API Key: Configure GEMINI_API_KEY in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ANALYSIS_CACHE_TTL_MS = 15 * 60 * 1000;
const ANALYSIS_CACHE_MAX = 25;
const analysisCache = new Map<string, { expiresAt: number; result: ResumeAnalysisResult }>();

function getCachedAnalysis(key: string): ResumeAnalysisResult | null {
  const entry = analysisCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    analysisCache.delete(key);
    return null;
  }
  return entry.result;
}

function setCachedAnalysis(key: string, result: ResumeAnalysisResult): void {
  if (analysisCache.size >= ANALYSIS_CACHE_MAX) {
    const oldestKey = analysisCache.keys().next().value;
    if (oldestKey) analysisCache.delete(oldestKey);
  }
  analysisCache.set(key, { expiresAt: Date.now() + ANALYSIS_CACHE_TTL_MS, result });
}

function buildAnalysisPrompt(jobDescription: string): string {
  const hasJD = jobDescription.trim().length > 0;
  return `You are an elite technical recruiter, ATS architect, and career strategist.
Analyze the provided candidate resume accurately without inventing fake experience or projects. Keep every summary, feedback line, rationale, and answer tip crisp, specific, and concise (1-2 sentences max per text field) for fast generation and high readability.

${
  hasJD
    ? `TARGET JOB DESCRIPTION:
"""
${jobDescription.trim().slice(0, 10000)}
"""
Score "jobMatch" against this target JD (targetLabel: job title from JD).`
    : `NO CUSTOM JOB DESCRIPTION PROVIDED.
Rank top 3 best-fit roles in "careerMatches", and evaluate "jobMatch" against the #1 role (targetLabel: #1 role title).`
}

Guidelines:
1. ATS Readiness:
   - Score overallScore (0-100) and the 4 subScores labeled strictly: "Section Completeness", "Action Verbs", "Quantified Impact", "Formatting & Readability". Keep feedback to 1 crisp sentence each; provide 3-4 high-impact improvementTips.
2. Job Match:
   - Provide 8-12 matchedKeywords and 5-8 missingKeywords, plus a concise 2-sentence summary.
3. Career Matches:
   - Provide EXACTLY 3 roles sorted descending by matchPercentage, with consistent candidateDimensions across all 3 and role-specific benchmarkDimensions (0-100).
4. 4-Week Upskilling Roadmap:
   - Provide EXACTLY 4 weeks (weekNumber 1-4) with 3 concise learningTasks per week and 1 concrete miniProjectTitle + brief miniProjectDescription + deliverable.
5. STAR Bullet Improver:
   - Rewrite 3 weak bullets directly from the resume using Action + Context + Quantified Result (use honest bracketed placeholders like [X%] only when metrics are absent).
6. Mock Interview Prep:
   - Provide EXACTLY 5 targeted questions spanning Technical, Project Deep-Dive, System Design, Gap Assessment, and Behavioral, each with 2-3 concise keyPoints.`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/analyze', (req: Request, res: Response, next: NextFunction) => {
    upload.single('resume')(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({
            error: 'File exceeds the 10MB maximum upload limit. Please upload a smaller PDF, DOCX, or TXT file.',
          });
        }
        return res.status(400).json({ error: `Upload error: ${err.message}` });
      }
      if (err) {
        return res.status(400).json({ error: 'Invalid file upload request.' });
      }
      next();
    });
  }, async (req: Request, res: Response) => {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ error: 'Please attach a resume file (.pdf, .docx, or .txt).' });
      }

      const ext = path.extname(file.originalname || '').toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext) && !ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return res.status(415).json({
          error: 'Unsupported file type. Please upload a .pdf, .docx, or .txt resume.',
        });
      }

      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return res.status(415).json({
          error: `Unsupported file extension "${ext || 'unknown'}". Allowed formats: .pdf, .docx, .txt.`,
        });
      }

      const jobDescription = typeof req.body?.jobDescription === 'string' ? req.body.jobDescription : '';
      const ai = getGeminiClient();
      const prompt = buildAnalysisPrompt(jobDescription);

      let contents: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      if (ext === '.pdf') {
        const base64Pdf = file.buffer.toString('base64');
        contents = [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: base64Pdf,
            },
          },
          { text: prompt },
        ];
      } else if (ext === '.docx') {
        const extracted = await mammoth.extractRawText({ buffer: file.buffer });
        const resumeText = (extracted.value || '').trim();
        if (resumeText.length < 40) {
          return res.status(400).json({
            error: 'Could not extract readable text from this DOCX file. Try saving it as a PDF or TXT file.',
          });
        }
        contents = [
          {
            text: `CANDIDATE RESUME TEXT:\n"""\n${resumeText.slice(0, 60000)}\n"""\n\n${prompt}`,
          },
        ];
      } else {
        const resumeText = file.buffer.toString('utf-8').trim();
        if (resumeText.length < 40) {
          return res.status(400).json({
            error: 'The uploaded TXT resume appears empty or too short to analyze.',
          });
        }
        contents = [
          {
            text: `CANDIDATE RESUME TEXT:\n"""\n${resumeText.slice(0, 60000)}\n"""\n\n${prompt}`,
          },
        ];
      }

      const wantsNdjson = (req.headers.accept || '').includes('application/x-ndjson');
      let streamStarted = false;
      let pingInterval: ReturnType<typeof setInterval> | null = null;

      const sendErrorResponse = (status: number, errorText: string) => {
        if (pingInterval) {
          clearInterval(pingInterval);
          pingInterval = null;
        }
        if (streamStarted && !res.writableEnded) {
          res.write(JSON.stringify({ type: 'error', status, error: errorText }) + '\n');
          res.end();
          return;
        }
        // Nginx intercepts 403/502/503/504 with HTML pages; use 400/500 so JSON error bodies always reach the client.
        const safeHttpStatus =
          status === 403 ? 400 : status === 502 || status === 503 || status === 504 ? 500 : status;
        return res.status(safeHttpStatus).json({ error: errorText });
      };

      const cacheKey = crypto
        .createHash('sha256')
        .update(file.buffer)
        .update('\0')
        .update(jobDescription.trim())
        .digest('hex');

      const cachedResult = getCachedAnalysis(cacheKey);
      if (cachedResult) {
        if (wantsNdjson) {
          res.status(200);
          res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache, no-transform');
          res.setHeader('X-Accel-Buffering', 'no');
          res.end(JSON.stringify({ type: 'result', analysis: cachedResult }) + '\n');
          return;
        }
        return res.json({ analysis: cachedResult });
      }

      if (wantsNdjson) {
        streamStarted = true;
        res.status(200);
        res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();
        res.write(JSON.stringify({ type: 'ping' }) + '\n');
        pingInterval = setInterval(() => {
          if (!res.writableEnded) {
            res.write(JSON.stringify({ type: 'ping' }) + '\n');
          }
        }, 2500);
        res.on('close', () => {
          if (pingInterval) {
            clearInterval(pingInterval);
            pingInterval = null;
          }
        });
      }

      try {
        const runWithTimeout = async <T>(
          label: string,
          timeoutMs: number,
          runner: (signal: AbortSignal) => Promise<T>
        ): Promise<T> => {
          const controller = new AbortController();
          let timer: ReturnType<typeof setTimeout> | null = null;
          const timeoutPromise = new Promise<never>((_resolve, reject) => {
            timer = setTimeout(() => {
              const timeoutErr = new Error(`${label} timed out after ${timeoutMs}ms`);
              controller.abort(timeoutErr);
              reject(timeoutErr);
            }, timeoutMs);
          });
          try {
            return await Promise.race([runner(controller.signal), timeoutPromise]);
          } finally {
            if (timer) clearTimeout(timer);
          }
        };

        const runModelDirect = (
          modelName: string,
          useLowThinking: boolean,
          externalSignal: AbortSignal
        ) =>
          ai.models.generateContent({
            model: modelName,
            contents: { parts: contents },
            config: {
              systemInstruction:
                'You are ResumePulse AI, an expert ATS engine and engineering career advisor. Always return strictly valid, concise JSON matching the requested schema without unnecessary verbosity.',
              responseMimeType: 'application/json',
              responseSchema: analysisResponseSchema,
              abortSignal: externalSignal,
              ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
            },
          });

        const attemptErrors: string[] = [];
        let response;
        let lastModelError: unknown;

        // Stage 1: Primary gemini-2.5-flash (supports native PDF inlineData & flat schema cleanly)
        const stage1Start = Date.now();
        try {
          response = await runWithTimeout('gemini-2.5-flash', 20000, (signal) =>
            runModelDirect('gemini-2.5-flash', false, signal)
          );
          console.info(`Analysis completed with gemini-2.5-flash in ${Date.now() - stage1Start}ms.`);
        } catch (stage1Err: unknown) {
          lastModelError = stage1Err;
          const s1Msg = extractServerErrorMessage(stage1Err, 'Primary model request failed');
          attemptErrors.push(`gemini-2.5-flash: ${s1Msg.slice(0, 160)}`);
          const isAuthOrConfigError =
            s1Msg.includes('Missing API Key') ||
            s1Msg.includes('API_KEY_INVALID') ||
            s1Msg.includes('PERMISSION_DENIED') ||
            s1Msg.includes('free tier is not available') ||
            s1Msg.includes('billing');
          if (isAuthOrConfigError) {
            throw stage1Err;
          }
          console.info(`Primary gemini-2.5-flash unavailable in ${Date.now() - stage1Start}ms; trying fallback models.`);
        }

        // Stage 2: Parallel fallback race (gemini-4-hydrogen LOW thinking + gemini-3.5-flash-lite)
        if (!response) {
          const stage2Start = Date.now();
          try {
            response = await runWithTimeout('fallback-stage', 16000, async (stageSignal) => {
              const f1Controller = new AbortController();
              const f2Controller = new AbortController();
              const onAbort = () => {
                f1Controller.abort(stageSignal.reason);
                f2Controller.abort(stageSignal.reason);
              };
              stageSignal.addEventListener('abort', onAbort, { once: true });

              const f1 = runModelDirect('gemini-4-hydrogen', true, f1Controller.signal)
                .then((res) => {
                  f2Controller.abort(new Error('Fallback gemini-4-hydrogen succeeded first'));
                  console.info(`Analysis completed with fallback gemini-4-hydrogen in ${Date.now() - stage2Start}ms.`);
                  return res;
                })
                .catch((err) => {
                  const msg = extractServerErrorMessage(err, 'Fallback model failed');
                  attemptErrors.push(`gemini-4-hydrogen: ${msg.slice(0, 140)}`);
                  throw err;
                });

              const f2 = runModelDirect('gemini-3.5-flash-lite', false, f2Controller.signal)
                .then((res) => {
                  f1Controller.abort(new Error('Fallback gemini-3.5-flash-lite succeeded first'));
                  console.info(`Analysis completed with fallback gemini-3.5-flash-lite in ${Date.now() - stage2Start}ms.`);
                  return res;
                })
                .catch((err) => {
                  const msg = extractServerErrorMessage(err, 'Fallback lite model failed');
                  attemptErrors.push(`gemini-3.5-flash-lite: ${msg.slice(0, 140)}`);
                  throw err;
                });

              try {
                return await Promise.any([f1, f2]);
              } finally {
                stageSignal.removeEventListener('abort', onAbort);
              }
            });
          } catch (stage2Err: unknown) {
            console.error('Fallback model stage failed:', stage2Err);
            lastModelError = stage2Err instanceof AggregateError ? stage2Err.errors[0] : stage2Err;
          }
        }

        if (!response) {
          const detail = extractServerErrorMessage(lastModelError, 'All configured Gemini models failed.');
          const hitQuota = attemptErrors.some((e) => e.includes('429') || e.includes('RESOURCE_EXHAUSTED') || e.includes('quota'));
          if (
            detail.includes('503') ||
            detail.includes('UNAVAILABLE') ||
            detail.includes('timed out') ||
            detail.includes('aborted')
          ) {
            return sendErrorResponse(
              503,
              hitQuota
                ? 'Gemini models are currently unavailable: your primary model quota was exceeded (429) and fallback models are experiencing temporary high demand (503 UNAVAILABLE). Wait a moment and retry, or check your API key quota/billing in Google AI Studio.'
                : 'Gemini models are temporarily experiencing high demand (503 UNAVAILABLE). Please wait a few seconds and click Retry Scan.'
            );
          }
          throw lastModelError instanceof Error ? lastModelError : new Error(detail);
        }

        const rawText = (response.text ?? '').trim();
        if (!rawText) {
          return sendErrorResponse(502, 'Gemini returned an empty response. Please try again.');
        }

        let cleanedJson = rawText
          .replace(/^```(?:json)?\s*/i, '')
          .replace(/\s*```$/i, '')
          .trim();

        let parsed: ResumeAnalysisResult;
        try {
          parsed = JSON.parse(cleanedJson) as ResumeAnalysisResult;
        } catch (parseErr: unknown) {
          console.error('JSON parse failed on raw model output:', parseErr);
          const startIdx = cleanedJson.indexOf('{');
          const endIdx = cleanedJson.lastIndexOf('}');
          if (startIdx !== -1 && endIdx > startIdx) {
            cleanedJson = cleanedJson.slice(startIdx, endIdx + 1);
            try {
              parsed = JSON.parse(cleanedJson) as ResumeAnalysisResult;
            } catch (fallbackParseErr: unknown) {
              console.error('Fallback JSON slice parse failed:', fallbackParseErr);
              return sendErrorResponse(502, 'The AI returned malformed JSON. Please retry the scan.');
            }
          } else {
            return sendErrorResponse(502, 'The AI returned malformed JSON. Please retry the scan.');
          }
        }
        if (
          !parsed ||
          !parsed.candidateProfile ||
          !parsed.atsReadiness ||
          !parsed.atsReadiness.subScores ||
          !parsed.jobMatch ||
          !Array.isArray(parsed.careerMatches) ||
          !Array.isArray(parsed.upskillingRoadmap) ||
          !Array.isArray(parsed.starRewrites) ||
          !Array.isArray(parsed.interviewQuestions)
        ) {
          return sendErrorResponse(
            502,
            'The AI returned an incomplete analysis structure. Please retry the scan.'
          );
        }

        parsed.jobMatch.hasCustomJobDescription = jobDescription.trim().length > 0;
        setCachedAnalysis(cacheKey, parsed);

        if (pingInterval) {
          clearInterval(pingInterval);
          pingInterval = null;
        }
        if (streamStarted) {
          if (!res.writableEnded) {
            res.write(JSON.stringify({ type: 'result', analysis: parsed }) + '\n');
            res.end();
          }
          return;
        }
        return res.json({ analysis: parsed });
      } catch (innerErr: unknown) {
        const message = extractServerErrorMessage(innerErr, 'Unexpected server error during resume analysis.');
        if (message.includes('Missing API Key')) {
          return sendErrorResponse(
            500,
            'Missing API Key: Please configure GEMINI_API_KEY in Settings > Secrets and reload the preview.'
          );
        }
        if (message.includes('free tier is not available') || message.includes('billing')) {
          return sendErrorResponse(403, `Gemini API error (403): ${message}`);
        }
        if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
          return sendErrorResponse(401, `Gemini API authentication error: ${message}`);
        }
        if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
          return sendErrorResponse(429, `Gemini API rate limit (429): ${message}`);
        }
        return sendErrorResponse(500, `Analysis failed: ${message}`);
      }
    } catch (error: unknown) {
      const message = extractServerErrorMessage(error, 'Unexpected server error during resume analysis.');
      if (message.includes('Missing API Key')) {
        return res.status(500).json({
          error: 'Missing API Key: Please configure GEMINI_API_KEY in Settings > Secrets and reload the preview.',
        });
      }
      return res.status(500).json({
        error: `Analysis failed: ${message}`,
      });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResumePulse AI server running on http://0.0.0.0:${PORT}`);
  });
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
