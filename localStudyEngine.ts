import type {
  DepthOption,
  GenerateStudyKitRequest,
  GenerateStudyKitResponse,
  RevisionDefinition,
  RevisionQuestion,
  StructuredNoteSection,
  StyleOption,
  TopicImage,
} from '../types/study';
import {
  buildConceptDiagramSvgDataUrl,
  deriveMindMapFromNotes,
} from '../utils/topicVisuals';

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have',
  'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may',
  'might', 'must', 'can', 'that', 'which', 'who', 'whom', 'whose', 'this', 'these',
  'those', 'it', 'its', 'they', 'their', 'them', 'we', 'our', 'you', 'your', 'into',
  'through', 'during', 'before', 'after', 'above', 'below', 'between', 'such', 'than',
  'more', 'most', 'other', 'some', 'only', 'also', 'very', 'just', 'over', 'under',
  'when', 'where', 'while', 'how', 'what', 'why', 'not', 'no', 'so', 'if', 'then',
  'each', 'all', 'both', 'many', 'much', 'about', 'against', 'within', 'without',
]);

const DEPTH_LIMITS: Record<
  DepthOption,
  { maxSections: number; pointsPerSection: number; maxCards: number; detailedSentences: number }
> = {
  concise: { maxSections: 4, pointsPerSection: 3, maxCards: 7, detailedSentences: 6 },
  balanced: { maxSections: 6, pointsPerSection: 5, maxCards: 12, detailedSentences: 10 },
  comprehensive: { maxSections: 9, pointsPerSection: 7, maxCards: 16, detailedSentences: 15 },
};

interface RawSection {
  heading: string;
  lines: string[];
}

interface ScoredSentence {
  text: string;
  index: number;
  sectionHeading: string;
  score: number;
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function splitSentences(text: string): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const blocks = normalized.split(/\n+/);
  const results: string[] = [];

  for (const block of blocks) {
    const clean = block.replace(/^[-*•]\s+/, '').trim();
    if (!clean) continue;

    // Split on sentence boundaries not preceded by common abbreviations or single digits
    const parts = clean.split(/(?<=[.!?])\s+(?=[A-Z0-9("'])/);
    for (const part of parts) {
      const s = part.trim();
      if (s.length >= 16) {
        results.push(s);
      }
    }
  }
  return results;
}

function isHeadingLine(line: string, nextLine?: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 95) return false;
  if (/^#{1,4}\s+/.test(trimmed)) return true;
  if (/^\d+\.\s+[A-Z]/.test(trimmed) && !/[.!?]$/.test(trimmed)) return true;
  if (/^[A-Z][A-Za-z0-9,&\s/-]{2,65}:$/.test(trimmed)) return true;

  // Title-cased standalone line followed by body text
  if (
    nextLine &&
    nextLine.trim().length > 40 &&
    !/[.!?]$/.test(trimmed) &&
    trimmed.split(/\s+/).length <= 10 &&
    /^[A-Z]/.test(trimmed)
  ) {
    const words = trimmed.split(/\s+/);
    const capitalizedCount = words.filter((w) => /^[A-Z0-9]/.test(w)).length;
    if (capitalizedCount / words.length >= 0.6) {
      return true;
    }
  }
  return false;
}

function cleanHeading(raw: string): string {
  return raw
    .replace(/^#{1,4}\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/:$/, '')
    .trim();
}

function parseRawSections(sourceText: string, fallbackTitle: string): RawSection[] {
  const lines = sourceText.replace(/\r\n/g, '\n').split('\n');
  const sections: RawSection[] = [];
  let current: RawSection = { heading: `${fallbackTitle} Overview`, lines: [] };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;

    if (isHeadingLine(line, lines[i + 1])) {
      if (current.lines.length > 0) {
        sections.push(current);
      }
      current = { heading: cleanHeading(line), lines: [] };
    } else {
      current.lines.push(line);
    }
  }

  if (current.lines.length > 0) {
    sections.push(current);
  }

  // If the text had no explicit headings and > 1 paragraph, split long single section cleanly
  if (sections.length === 1 && sections[0].lines.length >= 6) {
    const allLines = sections[0].lines;
    const chunkSize = Math.ceil(allLines.length / 3);
    const chunked: RawSection[] = [];
    for (let i = 0; i < allLines.length; i += chunkSize) {
      const slice = allLines.slice(i, i + chunkSize);
      const firstWords = slice[0].split(/\s+/).slice(0, 5).join(' ').replace(/[.,:;!?]+$/, '');
      chunked.push({
        heading: i === 0 ? `${fallbackTitle} — Core Foundations` : `${firstWords}...`,
        lines: slice,
      });
    }
    return chunked;
  }

  return sections;
}

function buildKeywordFrequencies(text: string, refinement: string): Map<string, number> {
  const freq = new Map<string, number>();
  for (const token of tokenizeWords(text)) {
    freq.set(token, (freq.get(token) ?? 0) + 1);
  }

  // Boost terms requested in the user's Custom Refinement input
  for (const refToken of tokenizeWords(refinement)) {
    freq.set(refToken, (freq.get(refToken) ?? 1) * 3 + 4);
  }

  return freq;
}

function scoreSentences(
  sections: RawSection[],
  freq: Map<string, number>,
  refinement: string,
  style: StyleOption
): ScoredSentence[] {
  const scored: ScoredSentence[] = [];
  const refLower = refinement.toLowerCase();
  const wantsDatesOrFormulas =
    refLower.includes('date') ||
    refLower.includes('formula') ||
    refLower.includes('equation') ||
    refLower.includes('number');

  let globalIndex = 0;
  for (const section of sections) {
    const sentences = splitSentences(section.lines.join('\n'));
    for (let i = 0; i < sentences.length; i += 1) {
      const text = sentences[i];
      const tokens = tokenizeWords(text);
      const tokenScore =
        tokens.length === 0
          ? 0
          : tokens.reduce((sum, t) => sum + (freq.get(t) ?? 0), 0) / Math.sqrt(tokens.length);

      let bonus = 0;
      if (i === 0) bonus += 2.2; // Topic sentence boost
      if (/\b(is|are|refers to|defined as|means|consists of|catalyzes|drives)\b/i.test(text)) {
        bonus += 1.8;
      }
      if (/(->|=|\b\d{4}\b|\b\d+%|\bpH\b|\bnm\b)/i.test(text)) {
        bonus += wantsDatesOrFormulas ? 6.0 : 2.0;
      }
      if (style === 'exam-prep' && /\b(because|however|although|therefore|unlike|consequence|cause)\b/i.test(text)) {
        bonus += 2.0;
      }
      if (style === 'beginner-friendly' && text.length < 180) {
        bonus += 1.2;
      }

      scored.push({
        text,
        index: globalIndex,
        sectionHeading: section.heading,
        score: tokenScore + bonus,
      });
      globalIndex += 1;
    }
  }

  return scored;
}

function formatBulletPoint(sentence: string, style: StyleOption): string {
  // Preserve existing "Term: description" bullets with bold formatting
  const colonMatch = sentence.match(/^([A-Z][A-Za-z0-9\s/()+-]{2,42}):\s+(.+)$/);
  if (colonMatch) {
    return `**${colonMatch[1].trim()}:** ${colonMatch[2].trim()}`;
  }

  // Highlight "X is/are ..." lead-in terms for scannability
  const defMatch = sentence.match(/^([A-Z][A-Za-z0-9\s()-]{2,38}?)\s+(is|are|refers to|marks)\s+(.+)$/);
  if (defMatch && style !== 'academic') {
    return `**${defMatch[1].trim()}** ${defMatch[2]} ${defMatch[3].trim()}`;
  }

  return sentence;
}

function extractDefinitions(sentences: ScoredSentence[], maxCount: number): RevisionDefinition[] {
  const seen = new Set<string>();
  const defs: RevisionDefinition[] = [];

  for (const s of sentences) {
    if (defs.length >= maxCount) break;
    const colon = s.text.match(/^([A-Z][A-Za-z0-9\s/()+-]{2,40}):\s+(.{15,240})$/);
    if (colon) {
      const term = colon[1].trim();
      const key = term.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        defs.push({ term, definition: colon[2].trim() });
      }
      continue;
    }

    const copula = s.text.match(
      /^((?:The\s+)?[A-Z][A-Za-z0-9\s()-]{2,38}?)\s+(?:is|are|refers to|means|serves as)\s+(.{18,220})$/
    );
    if (copula) {
      const term = copula[1].replace(/^The\s+/i, '').trim();
      const key = term.toLowerCase();
      if (!seen.has(key) && term.split(/\s+/).length <= 5) {
        seen.add(key);
        defs.push({ term, definition: copula[2].trim() });
      }
    }
  }

  return defs;
}

function extractFormulasAndFacts(sourceText: string, sentences: ScoredSentence[], maxCount: number): string[] {
  const facts: string[] = [];
  const seen = new Set<string>();

  // First check standalone equation lines
  for (const rawLine of sourceText.split('\n')) {
    const line = rawLine.trim();
    if (
      line.length >= 6 &&
      line.length <= 140 &&
      (/(->|=|\^)/.test(line) && /[A-Za-z0-9]/.test(line)) &&
      !line.endsWith('.')
    ) {
      if (!seen.has(line)) {
        seen.add(line);
        facts.push(line);
      }
    }
  }

  // Then extract sentences containing dates, measurements, equations, or percentages
  for (const s of sentences) {
    if (facts.length >= maxCount) break;
    if (/(->|=|\b1[0-9]{3}\b|\b20[0-9]{2}\b|\b\d+\s*(nm|pH|%|ATP|NADPH|hours|age)\b)/i.test(s.text)) {
      if (!seen.has(s.text)) {
        seen.add(s.text);
        facts.push(s.text);
      }
    }
  }

  return facts.slice(0, maxCount);
}

function buildExamQuestions(
  definitions: RevisionDefinition[],
  scored: ScoredSentence[],
  maxCount: number
): RevisionQuestion[] {
  const questions: RevisionQuestion[] = [];
  const used = new Set<string>();

  for (const def of definitions) {
    if (questions.length >= Math.ceil(maxCount / 2)) break;
    const q = `Define or explain the role of ${def.term}.`;
    if (!used.has(q)) {
      used.add(q);
      questions.push({ question: q, answerHint: def.definition });
    }
  }

  const topSentences = [...scored].sort((a, b) => b.score - a.score);
  for (const item of topSentences) {
    if (questions.length >= maxCount) break;
    const becauseMatch = item.text.match(/^(.+?)\s+because\s+(.+)$/i);
    if (becauseMatch) {
      const q = `Why does ${becauseMatch[1].replace(/^[A-Z]/, (c) => c.toLowerCase()).trim()}?`;
      if (!used.has(q)) {
        used.add(q);
        questions.push({ question: q, answerHint: `Because ${becauseMatch[2].trim()}` });
      }
      continue;
    }

    const q = `What key mechanism or point is highlighted under "${item.sectionHeading}"?`;
    if (!used.has(item.text)) {
      used.add(item.text);
      questions.push({ question: q, answerHint: item.text });
    }
  }

  return questions.slice(0, maxCount);
}

function buildFlashcards(
  definitions: RevisionDefinition[],
  facts: string[],
  scored: ScoredSentence[],
  maxCards: number
): GenerateStudyKitResponse['flashcards'] {
  const cards: GenerateStudyKitResponse['flashcards'] = [];
  const seenFronts = new Set<string>();

  for (const def of definitions) {
    if (cards.length >= maxCards) break;
    const front = `What is ${def.term}?`;
    if (!seenFronts.has(front)) {
      seenFronts.add(front);
      cards.push({
        front,
        back: def.definition,
        topicTag: 'Key Term',
      });
    }
  }

  for (const fact of facts) {
    if (cards.length >= maxCards) break;
    const yearMatch = fact.match(/\b(1[6-9]\d{2}|20\d{2})\b/);
    const front = yearMatch
      ? `What significant development occurred around ${yearMatch[1]}?`
      : `State the key formula or quantitative relationship: ${fact.slice(0, 48)}${fact.length > 48 ? '...' : ''}`;
    if (!seenFronts.has(front)) {
      seenFronts.add(front);
      cards.push({
        front,
        back: fact,
        topicTag: yearMatch ? 'Timeline' : 'Formula & Fact',
      });
    }
  }

  const ranked = [...scored].sort((a, b) => b.score - a.score);
  for (const item of ranked) {
    if (cards.length >= maxCards) break;
    const colon = item.text.match(/^([A-Z][A-Za-z0-9\s/()+-]{2,40}):\s+(.+)$/);
    const front = colon
      ? `Explain ${colon[1].trim()} (${item.sectionHeading}).`
      : `Recall a core takeaway from "${item.sectionHeading}": ${item.text.split(/\s+/).slice(0, 6).join(' ')}...`;
    const back = colon ? colon[2].trim() : item.text;

    if (!seenFronts.has(front) && !seenFronts.has(back)) {
      seenFronts.add(front);
      seenFronts.add(back);
      cards.push({
        front,
        back,
        topicTag: item.sectionHeading.slice(0, 22),
      });
    }
  }

  return cards.slice(0, maxCards);
}

function buildTopicOnlyKit(req: GenerateStudyKitRequest): GenerateStudyKitResponse {
  const topic = req.title.trim();
  const focusNote = req.customRefinement?.trim()
    ? ` Focus lens: ${req.customRefinement.trim()}.`
    : '';

  const sections: StructuredNoteSection[] = [
    {
      heading: `Core Foundations of ${topic}`,
      overview: `Offline study scaffold prepared for "${topic}" (${req.depth} depth · ${req.style} style).${focusNote}`,
      keyPoints: [
        `**Primary Scope:** Identify the overarching purpose, boundaries, and central thesis of **${topic}**.`,
        `**Foundational Terminology:** List the 5–8 essential vocabulary terms and their precise definitions within **${topic}**.`,
        `**Prerequisites:** Connect how prior chapters or foundational principles lead directly into **${topic}**.`,
      ],
    },
    {
      heading: `Mechanisms, Stages & Cause-and-Effect`,
      overview: `Break ${topic} into sequential stages, interacting components, or historical phases.`,
      keyPoints: [
        `**Inputs & Drivers:** What triggers or initiates the core process in **${topic}**?`,
        `**Key Steps or Phases:** Map the step-by-step progression from start to outcome.`,
        `**Outputs & Consequences:** Summarize the measurable products, impacts, or equations associated with **${topic}**.`,
      ],
    },
    {
      heading: `Exam Synthesis & Common Pitfalls`,
      overview: `Use active recall prompts below—or paste your textbook/lecture text anytime for instant extractive synthesis.`,
      keyPoints: [
        `**High-Yield Distinctions:** Compare closely related concepts inside **${topic}** that are commonly confused on exams.`,
        `**Evidence & Formulas:** Verify all key equations, dates, or numerical thresholds from your course text.`,
      ],
    },
  ];

  const topicImages = buildOfflineTopicImages(
    topic,
    sections,
    [{ term: topic, definition: 'Core concept under active-recall study.' }],
    [
      `Trace inputs, stages, and outputs of ${topic}`,
      `Master key terminology & definitions`,
      `Compare high-yield exam distinctions`,
    ]
  );

  const structuredNotes = {
    sections,
    keyTakeaways: [
      `Offline topic scaffold generated for "${topic}" with zero external API calls.`,
      'Paste lecture notes or a textbook excerpt (20+ words) anytime to extract exact terms, formulas, and facts directly from your source.',
      'Use the flashcards and exam prompts below to test active recall before your review session.',
    ],
  };

  return {
    isInsufficientInput: false,
    topicImages,
    mindMap: deriveMindMapFromNotes(topic, structuredNotes),
    structuredNotes,
    smartSummary: {
      tldr: `This offline study kit organizes "${topic}" into foundations, core mechanisms, and exam review prompts. Because no source passage was pasted, it provides a structured active-recall scaffold without inventing external facts. Paste your textbook or lecture notes anytime for full extractive synthesis.`,
      executive: `This offline study scaffold frames "${topic}" around core terminology, sequential mechanisms or historical drivers, and high-yield exam comparisons (${req.style} style, ${req.depth} depth).${focusNote} To automatically extract exact quotes, formulas, dates, and definitions directly from your curriculum, paste your raw notes into the studio above.`,
      detailed: `Section 1 establishes the foundational scope and vocabulary of "${topic}".\n\nSection 2 breaks down cause-and-effect chains, sequential stages, and measurable outcomes.\n\nSection 3 highlights exam distinctions and active-recall verification. Whenever you paste raw material in this offline codebase, NoteCraft Local scores sentences, mines definitions and equations, and builds grounded flashcards locally in your browser.`,
    },
    revisionSheet: {
      definitions: [
        {
          term: topic,
          definition: 'Central chapter or concept under active-recall review (paste source text to populate exact course definitions).',
        },
      ],
      coreConcepts: [
        `Define the primary goal and domain boundaries of ${topic}.`,
        `Trace the step-by-step cause-and-effect chain inside ${topic}.`,
        `Contrast the major sub-processes or competing factors within ${topic}.`,
      ],
      formulasAndFacts: [
        `Check course text for primary equations, dates, or constants tied to ${topic}.`,
      ],
      examQuestions: [
        {
          question: `In one concise paragraph, what is the core mechanism or thesis of ${topic}?`,
          answerHint: `Summarize the input -> process -> outcome chain in your own words, then verify against your notes.`,
        },
        {
          question: `Which two concepts within ${topic} are easiest to confuse, and how do they differ?`,
          answerHint: `Compare their location, driving conditions, and outputs.`,
        },
      ],
    },
    flashcards: [
      {
        front: `What is the central thesis or purpose of ${topic}?`,
        back: `State the overarching problem ${topic} solves or phenomenon it explains.`,
        topicTag: 'Overview',
      },
      {
        front: `What are the key inputs, steps, and outputs of ${topic}?`,
        back: `Trace the full sequence from initial trigger to final result.`,
        topicTag: 'Mechanism',
      },
      {
        front: `Which key formulas, dates, or terms govern ${topic}?`,
        back: `List the critical equations, constants, or milestones from your course notes.`,
        topicTag: 'High-Yield',
      },
      {
        front: `How does ${topic} connect to the previous or next chapter?`,
        back: `Identify how outputs of one stage feed into the next.`,
        topicTag: 'Synthesis',
      },
    ],
  };
}

function buildOfflineTopicImages(
  topicTitle: string,
  sections: StructuredNoteSection[],
  definitions: RevisionDefinition[],
  coreConcepts: string[]
): TopicImage[] {
  const sectionLabels = sections.map((s) => s.heading).slice(0, 4);
  const termLabels = definitions.map((d) => d.term).slice(0, 4);
  const conceptLabels = coreConcepts
    .map((c) => c.replace(/\*\*/g, '').split(/[.:]/)[0].slice(0, 28))
    .slice(0, 4);

  const lower = topicTitle.toLowerCase();
  const sampleCover = lower.includes('photosynthesis')
    ? '/assets/images/sample_biology_cover_1795688284888.jpg'
    : lower.includes('industrial revolution')
      ? '/assets/images/sample_history_cover_1795688285024.jpg'
      : lower.includes('neural network') || lower.includes('backpropagation')
        ? '/assets/images/sample_cs_cover_1795688284823.jpg'
        : null;

  const firstVisual: TopicImage = sampleCover
    ? {
        id: 'local-visual-1',
        title: `${topicTitle} — Illustrated Cover`,
        caption: `Visual overview framing the major themes and mechanisms of ${topicTitle}.`,
        searchQuery: topicTitle,
        imageUrl: sampleCover,
        sourceLabel: 'Bundled Study Artwork',
        kind: 'reference',
        keyLabels: sectionLabels.slice(0, 3),
      }
    : {
        id: 'local-visual-1',
        title: `${topicTitle} — Topic Map`,
        caption: `High-level structural map of the core sections covered in ${topicTitle}.`,
        searchQuery: topicTitle,
        imageUrl: buildConceptDiagramSvgDataUrl({
          title: topicTitle,
          subtitle: 'Structural overview of study sections',
          keyLabels: sectionLabels,
          variantIndex: 0,
        }),
        sourceLabel: 'Offline Concept Diagram',
        kind: 'diagram',
        keyLabels: sectionLabels,
      };

  const secondTitle =
    termLabels.length > 0 ? 'Key Terminology Network' : 'Core Concepts Breakdown';
  const secondLabels = termLabels.length > 0 ? termLabels : sectionLabels;

  const secondVisual: TopicImage = {
    id: 'local-visual-2',
    title: secondTitle,
    caption: `Essential terms and conceptual building blocks extracted for ${topicTitle}.`,
    searchQuery: secondTitle,
    imageUrl: buildConceptDiagramSvgDataUrl({
      title: secondTitle,
      subtitle: `Key definitions & building blocks in ${topicTitle}`,
      keyLabels: secondLabels,
      variantIndex: 1,
    }),
    sourceLabel: 'Offline Concept Diagram',
    kind: 'diagram',
    keyLabels: secondLabels,
  };

  const thirdTitle = sections[1]?.heading
    ? `Focus: ${sections[1].heading}`
    : `${topicTitle} — Study Pathways`;
  const thirdLabels = conceptLabels.length > 0 ? conceptLabels : sectionLabels;

  const thirdVisual: TopicImage = {
    id: 'local-visual-3',
    title: thirdTitle,
    caption:
      sections[1]?.overview ||
      `Visual study anchor connecting major processes and exam takeaways.`,
    searchQuery: thirdTitle,
    imageUrl: buildConceptDiagramSvgDataUrl({
      title: thirdTitle,
      subtitle: 'Process flow & exam synthesis anchors',
      keyLabels: thirdLabels,
      variantIndex: 2,
    }),
    sourceLabel: 'Offline Concept Diagram',
    kind: 'diagram',
    keyLabels: thirdLabels,
  };

  return [firstVisual, secondVisual, thirdVisual];
}

/**
 * Pure, deterministic, 100% offline study-kit generator.
 * Requires zero external API keys, zero network requests, and zero LLM calls.
 */
export function generateLocalStudyKit(req: GenerateStudyKitRequest): GenerateStudyKitResponse {
  const mode = req.mode === 'topic-only' ? 'topic-only' : 'source-grounded';
  const cleanTitle = req.title.trim() || 'Untitled Study Topic';
  const cleanSource = req.sourceText.trim();

  if (mode === 'topic-only' && cleanSource.length < 90) {
    return buildTopicOnlyKit(req);
  }

  const limits = DEPTH_LIMITS[req.depth];
  const refinement = req.customRefinement?.trim() ?? '';
  const rawSections = parseRawSections(cleanSource, cleanTitle);
  const freq = buildKeywordFrequencies(cleanSource, refinement);
  const scored = scoreSentences(rawSections, freq, refinement, req.style);

  if (scored.length === 0) {
    return {
      isInsufficientInput: true,
      insufficiencyReason:
        'Could not detect complete sentences in the pasted text. Paste clear sentences or switch to Topic Scaffold mode.',
      structuredNotes: { sections: [], keyTakeaways: [] },
      smartSummary: { tldr: '', executive: '', detailed: '' },
      revisionSheet: {
        definitions: [],
        coreConcepts: [],
        formulasAndFacts: [],
        examQuestions: [],
      },
      flashcards: [],
    };
  }

  // Build Structured Notes sections
  const sections: StructuredNoteSection[] = rawSections
    .slice(0, limits.maxSections)
    .map((raw) => {
      const sectionSentences = scored.filter((s) => s.sectionHeading === raw.heading);
      const topInSection = [...sectionSentences]
        .sort((a, b) => b.score - a.score)
        .slice(0, limits.pointsPerSection + 1)
        .sort((a, b) => a.index - b.index);

      const overview = topInSection[0]?.text ?? raw.lines[0] ?? '';
      const remaining = topInSection.slice(1, limits.pointsPerSection + 1);
      const keyPoints = (remaining.length > 0 ? remaining : topInSection).map((s) =>
        formatBulletPoint(s.text, req.style)
      );

      return {
        heading: raw.heading,
        overview,
        keyPoints,
      };
    });

  // Top global sentences sorted in reading order for extractive summaries
  const topGlobal = [...scored].sort((a, b) => b.score - a.score);
  const tldrSentences = topGlobal
    .slice(0, 3)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.text);

  const execSentences = topGlobal
    .slice(0, 5)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.text);

  const detailedSentences = topGlobal
    .slice(0, Math.min(scored.length, limits.detailedSentences))
    .sort((a, b) => a.index - b.index)
    .map((s) => s.text);

  const keyTakeaways = topGlobal
    .slice(0, Math.min(4, scored.length))
    .sort((a, b) => a.index - b.index)
    .map((s) => formatBulletPoint(s.text, req.style));

  const definitions = extractDefinitions(scored, req.depth === 'concise' ? 4 : 7);
  const formulasAndFacts = extractFormulasAndFacts(
    cleanSource,
    topGlobal,
    req.depth === 'concise' ? 4 : 6
  );
  const coreConcepts = topGlobal
    .slice(0, req.depth === 'concise' ? 4 : 6)
    .sort((a, b) => a.index - b.index)
    .map((s) => s.text);
  const examQuestions = buildExamQuestions(
    definitions,
    scored,
    req.depth === 'concise' ? 3 : 5
  );
  const flashcards = buildFlashcards(definitions, formulasAndFacts, scored, limits.maxCards);
  const topicImages = buildOfflineTopicImages(cleanTitle, sections, definitions, coreConcepts);
  const structuredNotes = {
    sections,
    keyTakeaways,
  };

  return {
    isInsufficientInput: false,
    insufficiencyReason: '',
    topicImages,
    mindMap: deriveMindMapFromNotes(cleanTitle, structuredNotes),
    structuredNotes,
    smartSummary: {
      tldr: tldrSentences.join(' '),
      executive: execSentences.join(' '),
      detailed: detailedSentences.join('\n\n'),
    },
    revisionSheet: {
      definitions,
      coreConcepts,
      formulasAndFacts,
      examQuestions,
    },
    flashcards,
  };
}
