export type StudySection =
  | "overview"
  | "summarizer"
  | "mcq"
  | "explainer"
  | "chat"
  | "about";

export type SummaryStyle = "concise" | "bullets" | "detailed";

export interface SummaryResult {
  title: string;
  executiveSummary: string;
  keyTakeaways: string[];
  keyTerms: Array<{ term: string; definition: string }>;
  studyTip: string;
  originalWordCount: number;
}

export type McqDifficulty = "foundational" | "intermediate" | "advanced";

export interface McqQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface McqResult {
  topicTitle: string;
  difficulty: McqDifficulty;
  questions: McqQuestion[];
}

export type ExplainLevel = "simple" | "standard" | "deep";

export interface ExplanationResult {
  conceptName: string;
  oneLineDefinition: string;
  plainEnglishExplanation: string;
  stepByStepBreakdown: Array<{ stepTitle: string; detail: string }>;
  examples: Array<{ title: string; scenario: string }>;
  commonMisconception: {
    myth: string;
    reality: string;
  };
  quickCheck: {
    question: string;
    answer: string;
  };
  level: ExplainLevel;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}

export interface StudyActivityStats {
  summariesGenerated: number;
  quizzesCompleted: number;
  conceptsExplained: number;
  chatQuestionsAsked: number;
  recentItems: Array<{
    id: string;
    feature: "Notes Summarizer" | "MCQ Generator" | "Concept Explainer" | "AI Study Chat";
    section: StudySection;
    title: string;
    timestamp: string;
  }>;
}
