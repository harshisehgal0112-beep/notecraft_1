export type DepthOption = 'concise' | 'balanced' | 'comprehensive';

export type StyleOption = 'exam-prep' | 'beginner-friendly' | 'academic' | 'bullet-first';

export type GenerationMode = 'source-grounded' | 'topic-only';

export type OutputTab = 'notes' | 'summary' | 'revision' | 'mindmap' | 'flashcards';

export type SummaryLength = 'tldr' | 'executive' | 'detailed';

export type FlashcardStatus = 'known' | 'review';

export interface StructuredNoteSubsection {
  subheading: string;
  bullets: string[];
}

export interface StructuredNoteSection {
  heading: string;
  overview: string;
  keyPoints: string[];
  subsections?: StructuredNoteSubsection[];
}

export interface SmartSummary {
  tldr: string;
  executive: string;
  detailed: string;
}

export interface RevisionDefinition {
  term: string;
  definition: string;
}

export interface RevisionQuestion {
  question: string;
  answerHint: string;
}

export interface RevisionSheet {
  definitions: RevisionDefinition[];
  coreConcepts: string[];
  formulasAndFacts: string[];
  examQuestions: RevisionQuestion[];
}

export interface TopicImage {
  id: string;
  title: string;
  caption: string;
  searchQuery: string;
  imageUrl: string;
  sourceLabel: string;
  kind: 'reference' | 'diagram';
  keyLabels?: string[];
}

export interface MindMapBranch {
  id: string;
  label: string;
  summary: string;
  children: string[];
}

export interface MindMapData {
  centralTopic: string;
  centralSubtitle: string;
  branches: MindMapBranch[];
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  topicTag: string;
}

export interface StudyKit {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  depth: DepthOption;
  style: StyleOption;
  mode?: GenerationMode;
  customRefinement: string;
  sourceText: string;
  sourceWordCount: number;
  sourceEstimatedTokens: number;
  isInsufficientInput: boolean;
  insufficiencyReason?: string;
  topicImages?: TopicImage[];
  mindMap?: MindMapData;
  structuredNotes: {
    sections: StructuredNoteSection[];
    keyTakeaways: string[];
  };
  smartSummary: SmartSummary;
  revisionSheet: RevisionSheet;
  flashcards: FlashcardItem[];
  flashcardStatuses: Record<string, FlashcardStatus>;
}

export interface GenerateStudyKitRequest {
  title: string;
  sourceText: string;
  depth: DepthOption;
  style: StyleOption;
  mode?: GenerationMode;
  customRefinement?: string;
}

export interface GenerateStudyKitResponse {
  isInsufficientInput: boolean;
  insufficiencyReason?: string;
  topicImages?: TopicImage[];
  mindMap?: MindMapData;
  structuredNotes: {
    sections: StructuredNoteSection[];
    keyTakeaways: string[];
  };
  smartSummary: SmartSummary;
  revisionSheet: RevisionSheet;
  flashcards: Array<{
    front: string;
    back: string;
    topicTag: string;
  }>;
}

export interface SampleDataset {
  id: string;
  subject: string;
  title: string;
  coverImage: string;
  accentTheme: 'emerald' | 'amber' | 'indigo';
  sourceText: string;
}
