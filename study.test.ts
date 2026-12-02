import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeContextMetrics,
  GEMINI_CONTEXT_WINDOW_TOKENS,
  validateStudyInput,
} from './textMetrics';
import {
  buildMarkdownFilename,
  computeFlashcardProgress,
  formatStudyKitAsMarkdown,
  shuffleFlashcards,
} from './exportStudyKit';
import {
  buildConceptDiagramSvgDataUrl,
  buildFallbackTopicVisuals,
  deriveMindMapFromNotes,
} from './topicVisuals';
import {
  buildMindMapSvgString,
  computeMindMapLayout,
} from './mindMapLayout';
import {
  classifyVisualKind,
  cleanTopicTitle,
  extractTopicKeywords,
  isAcceptableWikiThumbnail,
  scoreWikiCandidateRelevance,
} from '../../server/topicImages';
import type { FlashcardItem, MindMapData, StudyKit } from '../types/study';

test('computeContextMetrics handles empty and whitespace strings', () => {
  const empty = computeContextMetrics('   \n\t  ');
  assert.equal(empty.wordCount, 0);
  assert.equal(empty.estimatedTokens, 0);
  assert.equal(empty.contextPercent, 0);
  assert.equal(empty.contextPercentFormatted, '0.00%');
});

test('computeContextMetrics calculates word, token, and context window percentage', () => {
  const sample = Array(100).fill('photosynthesis').join(' ');
  const metrics = computeContextMetrics(sample);
  assert.equal(metrics.wordCount, 100);
  assert.ok(metrics.estimatedTokens >= 133);
  assert.ok(metrics.contextPercent > 0);
  assert.ok(metrics.contextPercent < 1);
  assert.equal(GEMINI_CONTEXT_WINDOW_TOKENS, 1_000_000);
});

test('validateStudyInput rejects missing title, empty text, or short text in source-grounded mode', () => {
  const noTitle = validateStudyInput('   ', 'A very long body of text '.repeat(20));
  assert.equal(noTitle.valid, false);

  const noText = validateStudyInput('Chapter 4', '   ');
  assert.equal(noText.valid, false);
  assert.equal(noText.canOfferTopicMode, true);

  const tooShort = validateStudyInput('Chapter 4', 'Short note only.');
  assert.equal(tooShort.valid, false);
  assert.equal(tooShort.canOfferTopicMode, true);
  assert.match(tooShort.reason ?? '', /too short/i);

  const topicOnly = validateStudyInput('Cellular Respiration - Chapter 4', '', 'topic-only');
  assert.equal(topicOnly.valid, true);

  const valid = validateStudyInput(
    'Photosynthesis',
    'Plants convert light energy into chemical energy inside chloroplasts through light-dependent reactions and the Calvin cycle. '.repeat(3)
  );
  assert.equal(valid.valid, true);
});

test('shuffleFlashcards returns a permutation without mutating the source array', () => {
  const cards: FlashcardItem[] = [
    { id: '1', front: 'Q1', back: 'A1', topicTag: 'Bio' },
    { id: '2', front: 'Q2', back: 'A2', topicTag: 'Bio' },
    { id: '3', front: 'Q3', back: 'A3', topicTag: 'Bio' },
    { id: '4', front: 'Q4', back: 'A4', topicTag: 'Bio' },
  ];
  const snapshot = cards.map((c) => c.id);
  const shuffled = shuffleFlashcards(cards, () => 0.1);

  assert.deepEqual(cards.map((c) => c.id), snapshot);
  assert.equal(shuffled.length, 4);
  assert.deepEqual(
    shuffled.map((c) => c.id).sort(),
    ['1', '2', '3', '4']
  );
});

test('computeFlashcardProgress calculates known, review, unmarked, and mastery percentage', () => {
  const cards: FlashcardItem[] = [
    { id: 'a', front: 'Q1', back: 'A1', topicTag: 'T' },
    { id: 'b', front: 'Q2', back: 'A2', topicTag: 'T' },
    { id: 'c', front: 'Q3', back: 'A3', topicTag: 'T' },
    { id: 'd', front: 'Q4', back: 'A4', topicTag: 'T' },
  ];
  const progress = computeFlashcardProgress(cards, {
    a: 'known',
    b: 'known',
    c: 'review',
  });

  assert.equal(progress.total, 4);
  assert.equal(progress.knownCount, 2);
  assert.equal(progress.reviewCount, 1);
  assert.equal(progress.unmarkedCount, 1);
  assert.equal(progress.masteryPercent, 50);
});

test('formatStudyKitAsMarkdown and buildMarkdownFilename produce clean Markdown output', () => {
  const kit: StudyKit = {
    id: 'kit-1',
    title: 'Cellular Respiration: Chapter 4!',
    createdAt: '2026-11-25T00:00:00Z',
    updatedAt: '2026-11-25T00:00:00Z',
    depth: 'balanced',
    style: 'exam-prep',
    customRefinement: '',
    sourceText: 'Sample text',
    sourceWordCount: 2,
    sourceEstimatedTokens: 3,
    isInsufficientInput: false,
    structuredNotes: {
      sections: [
        {
          heading: 'Glycolysis',
          overview: 'Occurs in the cytosol.',
          keyPoints: ['Splits glucose into two pyruvate molecules.'],
        },
      ],
      keyTakeaways: ['ATP is produced via substrate-level phosphorylation.'],
    },
    smartSummary: {
      tldr: 'Short TLDR.',
      executive: 'Executive paragraph.',
      detailed: 'Detailed overview.',
    },
    revisionSheet: {
      definitions: [{ term: 'Glycolysis', definition: 'Breakdown of glucose.' }],
      coreConcepts: ['Anaerobic pathway'],
      formulasAndFacts: ['Net 2 ATP per glucose'],
      examQuestions: [{ question: 'Where does glycolysis occur?', answerHint: 'Cytosol' }],
    },
    flashcards: [
      { id: 'c1', front: 'Where does glycolysis occur?', back: 'Cytosol', topicTag: 'Pathways' },
    ],
    flashcardStatuses: {},
  };

  assert.equal(buildMarkdownFilename(kit.title), 'cellular-respiration-chapter-4.md');
  const md = formatStudyKitAsMarkdown(kit);
  assert.match(md, /^# Cellular Respiration: Chapter 4!/);
  assert.match(md, /## Structured Notes/);
  assert.match(md, /## Smart Summary/);
  assert.match(md, /## Revision Sheet/);
  assert.match(md, /## Flashcards/);
  assert.match(md, /\*\*Glycolysis:\*\* Breakdown of glucose\./);
});

test('buildConceptDiagramSvgDataUrl generates valid escaped SVG data URLs with topic labels', () => {
  const url = buildConceptDiagramSvgDataUrl({
    title: 'ATP & NADH <Energy>',
    subtitle: 'Cellular respiration pathway overview',
    keyLabels: ['Glycolysis', 'Krebs Cycle', 'Electron Transport'],
    variantIndex: 1,
  });

  assert.ok(url.startsWith('data:image/svg+xml;charset=utf-8,'));
  const decoded = decodeURIComponent(url.replace('data:image/svg+xml;charset=utf-8,', ''));
  assert.match(decoded, /^<svg /);
  assert.match(decoded, /ATP &amp; NADH &lt;Energy&gt;/);
  assert.match(decoded, /Glycolysis/);
  assert.match(decoded, /Electron Transport/);
});

test('isAcceptableWikiThumbnail and classifyVisualKind filter icons and classify diagrams', () => {
  assert.equal(
    isAcceptableWikiThumbnail(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/7/74/CellRespiration.svg/960px-CellRespiration.svg.png',
      900,
      637
    ),
    true
  );
  assert.equal(
    isAcceptableWikiThumbnail(
      'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4a/Commons-logo.svg/240px-Commons-logo.svg.png',
      240,
      320
    ),
    false
  );
  assert.equal(
    isAcceptableWikiThumbnail('https://thumb.wikimedia.org/small.png', 120, 120),
    false
  );
  assert.equal(
    classifyVisualKind(
      'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/55/Photosynthesis_en.svg/960px-Photosynthesis_en.svg.png'
    ),
    'diagram'
  );
  assert.equal(
    classifyVisualKind(
      'https://upload.wikimedia.org/wikipedia/commons/8/87/Spinning_jenny.jpg'
    ),
    'reference'
  );
});

test('cleanTopicTitle and scoreWikiCandidateRelevance reject off-topic results and favor topic matches', () => {
  const cleaned = cleanTopicTitle('Cellular Respiration - Chapter 4');
  assert.equal(cleaned, 'Cellular Respiration');

  const topicKws = extractTopicKeywords(cleaned);
  const queryKws = extractTopicKeywords('Mitochondrion structure');

  const relevantScore = scoreWikiCandidateRelevance(
    'Mitochondrion',
    'https://thumb.wikimedia.org/wikipedia/commons/Mitochondrion_diagram.svg.png',
    queryKws,
    topicKws
  );
  const unrelatedScore = scoreWikiCandidateRelevance(
    'John Smith (politician)',
    'https://upload.wikimedia.org/wikipedia/commons/John_Smith.jpg',
    queryKws,
    topicKws
  );

  assert.ok(relevantScore >= 4);
  assert.equal(unrelatedScore, 0);
});

test('computeMindMapLayout and buildMindMapSvgString position branches without overlap and respect collapse state', () => {
  const mindMap: MindMapData = {
    centralTopic: 'Neural Networks',
    centralSubtitle: 'Core architecture and training',
    branches: [
      { id: 'b1', label: 'Perceptron', summary: 'Linear unit', children: ['Weights', 'Bias', 'Activation'] },
      { id: 'b2', label: 'Backpropagation', summary: 'Gradient flow', children: ['Chain Rule', 'Loss'] },
      { id: 'b3', label: 'Optimization', summary: 'Parameter updates', children: ['SGD', 'Learning Rate'] },
      { id: 'b4', label: 'Regularization', summary: 'Prevent overfitting', children: ['Dropout', 'L2 Decay'] },
    ],
  };

  const expanded = computeMindMapLayout(mindMap, {});
  assert.equal(expanded.branches.length, 4);
  assert.equal(expanded.branches[0].leaves.length, 3);
  assert.ok(expanded.height >= 520);

  // Ensure right-side branches are to the right of the center hub and left-side branches to the left,
  // and all branches and leaves remain strictly inside canvas bounds [0, width].
  for (const b of expanded.branches) {
    assert.ok(b.x >= 0 && b.x + b.w <= expanded.width);
    if (b.side === 'right') {
      assert.ok(b.x > expanded.centerX + expanded.centerW / 2);
    } else {
      assert.ok(b.x + b.w < expanded.centerX - expanded.centerW / 2);
    }
    for (const leaf of b.leaves) {
      assert.ok(leaf.x >= 0 && leaf.x + leaf.w <= expanded.width);
    }
  }

  const collapsed = computeMindMapLayout(mindMap, { b1: true });
  assert.equal(collapsed.branches[0].leaves.length, 0);

  const svg = buildMindMapSvgString(mindMap, {}, false);
  assert.match(svg, /^<svg /);
  assert.match(svg, /Neural Networks/);
  assert.match(svg, /Backpropagation/);
});

test('buildFallbackTopicVisuals and deriveMindMapFromNotes synthesize visuals and mind maps for legacy saved kits', () => {
  const notes = {
    sections: [
      {
        heading: 'Light Reactions',
        overview: 'Convert solar photons into ATP and NADPH.',
        keyPoints: ['**Photolysis:** Splits water into oxygen and protons.'],
      },
      {
        heading: 'Calvin Cycle',
        overview: 'Fixes carbon dioxide into glucose in the stroma.',
        keyPoints: ['**RuBisCO:** Catalyzes carbon fixation.'],
      },
    ],
    keyTakeaways: ['Chloroplasts coordinate light and carbon reactions.'],
  };

  const visuals = buildFallbackTopicVisuals('Photosynthesis', notes);
  assert.equal(visuals.length, 2);
  assert.ok(visuals[0].imageUrl.startsWith('data:image/svg+xml'));

  const mindMap = deriveMindMapFromNotes('Photosynthesis', notes);
  assert.equal(mindMap.centralTopic, 'Photosynthesis');
  assert.equal(mindMap.branches.length, 2);
  assert.equal(mindMap.branches[0].label, 'Light Reactions');
});
