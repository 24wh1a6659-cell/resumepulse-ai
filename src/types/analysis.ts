export interface SubScore {
  label: string;
  score: number;
  feedback: string;
}

export interface CategorizedSkills {
  category: string;
  skills: string[];
}

export interface SkillDimensions {
  frontendUi: number;
  backendApis: number;
  dataMl: number;
  cloudDevops: number;
  systemDesign: number;
  productLeadership: number;
}

export interface CareerRoleMatch {
  id: string;
  roleTitle: string;
  matchPercentage: number;
  salaryBand: string;
  growthOutlook: string;
  summary: string;
  matchingSkills: string[];
  missingSkills: string[];
  candidateDimensions: SkillDimensions;
  benchmarkDimensions: SkillDimensions;
}

export interface RoadmapWeek {
  weekNumber: number;
  theme: string;
  focusTags: string[];
  estimatedHours: number;
  learningTasks: string[];
  miniProjectTitle: string;
  miniProjectDescription: string;
  deliverable: string;
}

export interface StarRewrite {
  id: string;
  sectionContext: string;
  originalBullet: string;
  upgradedBullet: string;
  rationale: string;
  impactFocus: string;
}

export type InterviewCategory =
  | 'Technical'
  | 'Project Deep-Dive'
  | 'System Design'
  | 'Gap Assessment'
  | 'Behavioral';

export type InterviewDifficulty = 'Foundational' | 'Intermediate' | 'Senior / Deep';

export interface InterviewQuestion {
  id: string;
  category: InterviewCategory;
  difficulty: InterviewDifficulty;
  question: string;
  contextReference: string;
  howToAnswer: {
    keyPoints: string[];
    whatTheyTest: string;
    pitfallToAvoid: string;
  };
}

export interface ResumeAnalysisResult {
  candidateProfile: {
    fullName: string;
    headline: string;
    yearsOfExperience: number;
    experienceLevel: string;
    locationOrSummary: string;
    educationSummary: string;
    categorizedSkills: CategorizedSkills[];
  };
  atsReadiness: {
    overallScore: number;
    verdict: string;
    subScores: {
      sectionCompleteness: SubScore;
      actionVerbs: SubScore;
      quantifiedImpact: SubScore;
      formattingReadability: SubScore;
    };
    improvementTips: string[];
  };
  jobMatch: {
    score: number;
    targetLabel: string;
    hasCustomJobDescription: boolean;
    summary: string;
    matchedKeywords: string[];
    missingKeywords: string[];
  };
  careerMatches: CareerRoleMatch[];
  upskillingRoadmap: RoadmapWeek[];
  starRewrites: StarRewrite[];
  interviewQuestions: InterviewQuestion[];
}

export interface AnalysisHistoryItem {
  id: string;
  createdAt: string;
  fileName: string;
  fileSizeBytes: number;
  jobDescriptionSnippet: string;
  result: ResumeAnalysisResult;
}
