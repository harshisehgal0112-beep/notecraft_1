import type { GenerationMode } from '../types/study';

export const GEMINI_CONTEXT_WINDOW_TOKENS = 1_000_000;
export const MIN_MEANINGFUL_WORDS = 25;
export const MIN_MEANINGFUL_CHARS = 120;

export interface ContextWindowMetrics {
  wordCount: number;
  charCount: number;
  estimatedTokens: number;
  contextPercent: number;
  contextPercentFormatted: string;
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

/**
 * Estimates token count and Gemini context window utilization from raw study text.
 * Uses a standard ~1.33 tokens-per-word / 4 chars-per-token upper-bound heuristic
 * so users have a conservative, reliable reading of context headroom.
 */
export function computeContextMetrics(text: string): ContextWindowMetrics {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      wordCount: 0,
      charCount: 0,
      estimatedTokens: 0,
      contextPercent: 0,
      contextPercentFormatted: '0.00%',
      capacityLabel: 'Ready for short notes or full chapters',
    };
  }

  const wordCount = countWords(trimmed);
  const charCount = text.length;

  // Blend word-based and character-based estimates to handle dense formulas/URLs
  const wordBasedTokens = Math.ceil(wordCount * 1.33);
  const charBasedTokens = Math.ceil(charCount / 4);
  const estimatedTokens = Math.max(wordBasedTokens, charBasedTokens);

  const rawPercent = (estimatedTokens / GEMINI_CONTEXT_WINDOW_TOKENS) * 100;
  const contextPercent = Math.min(100, rawPercent);

  const contextPercentFormatted =
    contextPercent > 0 && contextPercent < 0.01
      ? '<0.01%'
      : `${contextPercent.toFixed(2)}%`;

  let capacityLabel = 'Ample headroom';
  if (contextPercent >= 85) {
    capacityLabel = 'Approaching context limit';
  } else if (contextPercent >= 50) {
    capacityLabel = 'Large document · Halfway through window';
  } else if (wordCount >= 1500) {
    capacityLabel = 'Long-context mode · Plenty of headroom';
  }

  return {
    wordCount,
    charCount,
    estimatedTokens,
    contextPercent,
    contextPercentFormatted,
    capacityLabel,
  };
}

/**
 * Validates whether the user's title and pasted text contain enough substance
 * to generate accurate, grounded study materials without hallucinating.
 */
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
        'NoteCraft AI stays 100% grounded in your pasted material by default. Paste your lecture notes or textbook excerpt above, try a sample, or generate directly from your topic title.',
    };
  }

  const metrics = computeContextMetrics(cleanSource);
  if (metrics.wordCount < MIN_MEANINGFUL_WORDS || cleanSource.length < MIN_MEANINGFUL_CHARS) {
    return {
      valid: false,
      canOfferTopicMode: cleanTitle.length >= 3,
      reason: `Your pasted text is too short (${metrics.wordCount} words) for strictly source-grounded notes—please paste at least ${MIN_MEANINGFUL_WORDS} words, try a sample, or generate directly from your topic title.`,
    };
  }

  return { valid: true };
}
