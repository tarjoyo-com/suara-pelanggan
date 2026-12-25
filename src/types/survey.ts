export type QuestionType = 'rating' | 'single_choice' | 'multi_choice' | 'short_text' | 'text';

export type MetricKey =
  | 'satisfaction'
  | 'comfort'
  | 'source'
  | 'reason'
  | 'price'
  | 'quality'
  | 'suggestion'
  | 'custom';

export interface SurveyQuestion {
  id: string;
  title: string;
  prompt: string;
  description?: string;
  type: QuestionType;
  options: string[];
  minLabel?: string;
  maxLabel?: string;
  imageUrl?: string;
  metricKey?: string;
  order: number;
  required: boolean;
  active: boolean;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export type AnswerValue = number | string | string[];

export interface SurveyResponse {
  id: string;
  submittedAt: Date | null;
  customerName: string;
  whatsappNumber: string;
  satisfactionScore: number;
  comfortScore: number;
  priceScore: number;
  qualityScore: number;
  sourceChoice: string;
  reasonChoices: string[];
  suggestionText: string;
  answersMap: Record<string, AnswerValue>;
  isSample: boolean;
}

export interface StoreSetting {
  storeName: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  heroImageUrl?: string;
  thankYouTitle: string;
  thankYouMessage: string;
  updatedAt?: Date | null;
}

// Validation limits synced verbatim with firebase-blueprint.json and firestore.rules
export const FIELD_LIMITS = {
  customerName: 100,
  whatsappNumber: 25,
  questionTitle: 100,
  questionPrompt: 300,
  questionDescription: 300,
  optionLabel: 120,
  maxOptions: 5,
  scaleLabel: 60,
  imageUrl: 500,
  questionImageUrl: 450000,
  heroImageUrl: 450000,
  metricKey: 50,
  sourceChoice: 120,
  shortText: 200,
  suggestionText: 1000,
  maxAnswersKeys: 30,
  storeName: 100,
  welcomeTitle: 160,
  welcomeSubtitle: 400,
  thankYouTitle: 160,
  thankYouMessage: 400,
  adminPasswordMin: 6,
  adminPasswordMax: 64,
} as const;
