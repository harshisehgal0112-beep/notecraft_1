import type { GenerationMode } from '../types/study';

export const LOCAL_ENGINE_MAX_WORDS = 50_000;
export const MIN_MEANINGFUL_WORDS = 20;
export const MIN_MEANINGFUL_CHARS = 90;

export interface LocalTextMetrics {
  wordCount: number;
  charCount: number;
  sentenceCount: number;
  estimatedReadingMinutes: number;
  capacityPercent: number;
  capacityLabel: string;
}

export interface InputValidationResult {
  valid: boolean;
  reason?: string;
  canOfferTopicMode?: boolean;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function computeLocalTextMetrics(text: string): LocalTextMetrics {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      wordCount: 0,
      charCount: 0,
      sentenceCount: 0,
      estimatedReadingMinutes: 0,
      capacityPercent: 0,
      capacityLabel: 'Offline NLP engine ready · Zero external API calls',
    };
  }

  const wordCount = countWords(trimmed);
  const charCount = text.length;
  const sentenceCount = trimmed
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((s) => s.trim().length > 0).length;
  const estimatedReadingMinutes = Math.max(1, Math.ceil(wordCount / 220));

  const rawPercent = (wordCount / LOCAL_ENGINE_MAX_WORDS) * 100;
  const capacityPercent = Math.min(100, rawPercent);

  let capacityLabel = 'Instant local synthesis';
  if (capacityPercent >= 85) {
    capacityLabel = 'Very large document · Local processing';
  } else if (wordCount >= 1500) {
    capacityLabel = 'Long-document mode · 100% offline';
  }

  return {
    wordCount,
    charCount,
    sentenceCount,
    estimatedReadingMinutes,
    capacityPercent,
    capacityLabel,
  };
}

export function validateStudyInput(
  title: string,
  sourceText: string,
  mode: GenerationMode = 'source-grounded'
): InputValidationResult {
  const cleanTitle = title.trim();
  const cleanSource = sourceText.trim();

  if (!cleanTitle) {
    return {
      valid: false,
      reason: 'Please enter a topic or chapter title so your notes and flashcards stay organized.',
    };
  }

  if (mode === 'topic-only') {
    if (cleanTitle.length < 3) {
      return {
        valid: false,
        reason: 'Please enter a clearer topic or chapter title (at least 3 characters).',
      };
    }
    return { valid: true };
  }

  if (!cleanSource) {
    return {
      valid: false,
      canOfferTopicMode: cleanTitle.length >= 3,
      reason:
        'Paste lecture notes or textbook text for local extractive synthesis, load a sample, or generate an offline study scaffold directly from your topic title.',
    };
  }

  const metrics = computeLocalTextMetrics(cleanSource);
  if (metrics.wordCount < MIN_MEANINGFUL_WORDS || cleanSource.length < MIN_MEANINGFUL_CHARS) {
    return {
      valid: false,
      canOfferTopicMode: cleanTitle.length >= 3,
      reason: `Your pasted text has ${metrics.wordCount} words. Paste at least ${MIN_MEANINGFUL_WORDS} words for grounded local extraction, or generate an offline study scaffold from your topic title.`,
    };
  }

  return { valid: true };
}
