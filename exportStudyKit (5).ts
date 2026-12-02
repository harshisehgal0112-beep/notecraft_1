import type { FlashcardItem, FlashcardStatus, StudyKit } from '../types/study';

export interface FlashcardProgressStats {
  total: number;
  knownCount: number;
  reviewCount: number;
  unmarkedCount: number;
  masteryPercent: number;
}

export function formatStudyKitAsMarkdown(kit: StudyKit): string {
  const lines: string[] = [];

  lines.push(`# ${kit.title}`);
  lines.push('');
  lines.push(`*Generated locally by NoteCraft Local (Offline) · Depth: ${kit.depth} · Style: ${kit.style}*`);
  lines.push('');

  lines.push('## Smart Summary');
  lines.push('');
  lines.push('### TL;DR');
  lines.push(kit.smartSummary.tldr);
  lines.push('');
  lines.push('### Executive Summary');
  lines.push(kit.smartSummary.executive);
  lines.push('');
  lines.push('### Detailed Overview');
  lines.push(kit.smartSummary.detailed);
  lines.push('');

  lines.push('## Structured Notes');
  lines.push('');
  for (const section of kit.structuredNotes.sections) {
    lines.push(`### ${section.heading}`);
    if (section.overview) {
      lines.push(section.overview);
      lines.push('');
    }
    for (const point of section.keyPoints) {
      lines.push(`- ${point}`);
    }
    if (section.subsections && section.subsections.length > 0) {
      for (const sub of section.subsections) {
        lines.push('');
        lines.push(`#### ${sub.subheading}`);
        for (const bullet of sub.bullets) {
          lines.push(`- ${bullet}`);
        }
      }
    }
    lines.push('');
  }

  if (kit.structuredNotes.keyTakeaways.length > 0) {
    lines.push('### Key Takeaways');
    for (const takeaway of kit.structuredNotes.keyTakeaways) {
      lines.push(`- ${takeaway}`);
    }
    lines.push('');
  }

  if (kit.topicImages && kit.topicImages.length > 0) {
    lines.push('### Topic Visuals');
    for (const visual of kit.topicImages) {
      lines.push(`- **${visual.title}:** ${visual.caption}`);
    }
    lines.push('');
  }

  lines.push('## Revision Sheet');
  lines.push('');
  if (kit.revisionSheet.definitions.length > 0) {
    lines.push('### Key Definitions');
    for (const def of kit.revisionSheet.definitions) {
      lines.push(`- **${def.term}:** ${def.definition}`);
    }
    lines.push('');
  }
  if (kit.revisionSheet.coreConcepts.length > 0) {
    lines.push('### Core Concepts');
    for (const concept of kit.revisionSheet.coreConcepts) {
      lines.push(`- ${concept}`);
    }
    lines.push('');
  }
  if (kit.revisionSheet.formulasAndFacts.length > 0) {
    lines.push('### Formulas & Critical Facts');
    for (const fact of kit.revisionSheet.formulasAndFacts) {
      lines.push(`- ${fact}`);
    }
    lines.push('');
  }
  if (kit.revisionSheet.examQuestions.length > 0) {
    lines.push('### Likely Exam Questions');
    kit.revisionSheet.examQuestions.forEach((q, idx) => {
      lines.push(`${idx + 1}. **${q.question}**`);
      lines.push(`   - *Answer Key:* ${q.answerHint}`);
    });
    lines.push('');
  }

  if (kit.mindMap && kit.mindMap.branches.length > 0) {
    lines.push('## Mind Map');
    lines.push('');
    lines.push(`**Central Topic:** ${kit.mindMap.centralTopic}`);
    lines.push('');
    for (const branch of kit.mindMap.branches) {
      lines.push(`### ${branch.label}`);
      if (branch.summary) {
        lines.push(branch.summary);
      }
      for (const child of branch.children) {
        lines.push(`- ${child}`);
      }
      lines.push('');
    }
  }

  if (kit.flashcards.length > 0) {
    lines.push('## Flashcards');
    lines.push('');
    kit.flashcards.forEach((card, idx) => {
      lines.push(`**Card ${idx + 1}** *(${card.topicTag})*`);
      lines.push(`- **Q:** ${card.front}`);
      lines.push(`- **A:** ${card.back}`);
      lines.push('');
    });
  }

  return lines.join('\n').trim() + '\n';
}

export function buildMarkdownFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'notecraft-local-study-kit'}.md`;
}

export function shuffleFlashcards<T extends FlashcardItem>(
  cards: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function computeFlashcardProgress(
  cards: readonly FlashcardItem[],
  statuses: Record<string, FlashcardStatus>
): FlashcardProgressStats {
  const total = cards.length;
  if (total === 0) {
    return {
      total: 0,
      knownCount: 0,
      reviewCount: 0,
      unmarkedCount: 0,
      masteryPercent: 0,
    };
  }

  let knownCount = 0;
  let reviewCount = 0;
  let unmarkedCount = 0;

  for (const card of cards) {
    const status = statuses[card.id];
    if (status === 'known') {
      knownCount += 1;
    } else if (status === 'review') {
      reviewCount += 1;
    } else {
      unmarkedCount += 1;
    }
  }

  const masteryPercent = Math.round((knownCount / total) * 100);
  return {
    total,
    knownCount,
    reviewCount,
    unmarkedCount,
    masteryPercent,
  };
}
