export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: Date;
}

export enum AppState {
  SETUP = 'SETUP',
  INTERVIEW = 'INTERVIEW',
  FEEDBACK = 'FEEDBACK',
}

export interface InterviewContext {
  jobDescription: string;
  resumeFile: File | null;
  resumeBase64: string | null;
  resumeMimeType: string | null;
}

export interface FeedbackData {
  fitAssessment: string;
  improvements: string;
  corrections: Array<{
    question: string;
    candidateAnswer: string;
    betterAnswer: string;
  }>;
  rawAnalysis: string;
}