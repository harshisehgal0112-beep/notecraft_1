import test from 'node:test';
import assert from 'node:assert/strict';
import { generateLocalStudyKit } from './localStudyEngine';
import { SAMPLE_DATASETS } from '../data/samples';
import { validateStudyInput } from '../utils/textMetrics';

test('localStudyEngine generates structured notes, summaries, revision sheet, and flashcards offline for Biology sample', () => {
  const bio = SAMPLE_DATASETS[0];
  const kit = generateLocalStudyKit({
    title: bio.title,
    sourceText: bio.sourceText,
    depth: 'balanced',
    style: 'exam-prep',
    mode: 'source-grounded',
  });

  assert.equal(kit.isInsufficientInput, false);
  assert.ok(kit.structuredNotes.sections.length >= 4);
  assert.ok(kit.structuredNotes.keyTakeaways.length >= 3);
  assert.ok(kit.smartSummary.tldr.length > 50);
  assert.ok(kit.smartSummary.executive.length > kit.smartSummary.tldr.length * 0.8);
  assert.ok(kit.smartSummary.detailed.length >= kit.smartSummary.executive.length);
  assert.ok(kit.revisionSheet.definitions.length >= 1);
  assert.ok(kit.revisionSheet.formulasAndFacts.length >= 1);
  assert.ok(kit.revisionSheet.examQuestions.length >= 3);
  assert.ok(kit.flashcards.length >= 6);
  assert.ok(Array.isArray(kit.topicImages) && kit.topicImages.length === 3);
  assert.ok(kit.topicImages.every((img) => img.imageUrl.length > 10 && img.title.length > 0));
  assert.ok(kit.mindMap && kit.mindMap.branches.length >= 4);
  assert.equal(kit.mindMap.centralTopic, bio.title);
});

test('localStudyEngine respects concise vs comprehensive depth and custom refinement', () => {
  const history = SAMPLE_DATASETS[1];
  const concise = generateLocalStudyKit({
    title: history.title,
    sourceText: history.sourceText,
    depth: 'concise',
    style: 'bullet-first',
    mode: 'source-grounded',
  });

  const comprehensive = generateLocalStudyKit({
    title: history.title,
    sourceText: history.sourceText,
    depth: 'comprehensive',
    style: 'exam-prep',
    mode: 'source-grounded',
    customRefinement: 'Focus on steam engine 1769 and Factory Act 1833',
  });

  assert.ok(comprehensive.flashcards.length > concise.flashcards.length);
  const combinedDetailed = comprehensive.smartSummary.detailed + comprehensive.revisionSheet.formulasAndFacts.join(' ');
  assert.match(combinedDetailed, /1769|1833/);
});

test('localStudyEngine supports topic-only offline study scaffolds without source text', () => {
  const validation = validateStudyInput('Cellular Respiration - Chapter 4', '', 'topic-only');
  assert.equal(validation.valid, true);

  const kit = generateLocalStudyKit({
    title: 'Cellular Respiration - Chapter 4',
    sourceText: '',
    depth: 'balanced',
    style: 'exam-prep',
    mode: 'topic-only',
  });

  assert.equal(kit.isInsufficientInput, false);
  assert.equal(kit.structuredNotes.sections.length, 3);
  assert.ok(kit.flashcards.length >= 4);
  assert.match(kit.structuredNotes.sections[0].heading, /Cellular Respiration/);
  assert.ok(Array.isArray(kit.topicImages) && kit.topicImages.length === 3);
  assert.ok(kit.topicImages.every((img) => img.imageUrl.startsWith('data:image/svg+xml')));
  assert.ok(kit.mindMap && kit.mindMap.branches.length === 3);
  assert.equal(kit.mindMap.centralTopic, 'Cellular Respiration - Chapter 4');
});
