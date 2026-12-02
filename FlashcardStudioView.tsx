import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import type { FlashcardItem, FlashcardStatus } from '../types/study';
import {
  computeFlashcardProgress,
  shuffleFlashcards,
} from '../utils/exportStudyKit';
import { RichInlineText } from './RichInlineText';

interface FlashcardStudioViewProps {
  kitId: string;
  flashcards: FlashcardItem[];
  statuses: Record<string, FlashcardStatus>;
  onSetCardStatus: (cardId: string, status: FlashcardStatus) => void;
}

type DeckFilter = 'all' | 'review' | 'known';

export function FlashcardStudioView({
  kitId,
  flashcards,
  statuses,
  onSetCardStatus,
}: FlashcardStudioViewProps) {
  const [orderedCards, setOrderedCards] = useState<FlashcardItem[]>(flashcards);
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    setOrderedCards(flashcards);
    setFilter('all');
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [kitId, flashcards]);

  const progress = useMemo(
    () => computeFlashcardProgress(flashcards, statuses),
    [flashcards, statuses]
  );

  const visibleCards = useMemo(() => {
    if (filter === 'all') return orderedCards;
    if (filter === 'known') {
      return orderedCards.filter((c) => statuses[c.id] === 'known');
    }
    return orderedCards.filter((c) => statuses[c.id] !== 'known');
  }, [orderedCards, filter, statuses]);

  const safeIndex =
    visibleCards.length === 0
      ? 0
      : Math.min(currentIndex, visibleCards.length - 1);
  const activeCard = visibleCards[safeIndex] ?? null;

  const handleNext = () => {
    if (visibleCards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % visibleCards.length);
  };

  const handlePrev = () => {
    if (visibleCards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) =>
      prev - 1 < 0 ? visibleCards.length - 1 : prev - 1
    );
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsFlipped(false);
        setCurrentIndex((prev) =>
          visibleCards.length === 0 ? 0 : (prev + 1) % visibleCards.length
        );
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsFlipped(false);
        setCurrentIndex((prev) =>
          visibleCards.length === 0
            ? 0
            : prev - 1 < 0
            ? visibleCards.length - 1
            : prev - 1
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visibleCards.length]);

  const handleShuffle = () => {
    setOrderedCards((prev) => shuffleFlashcards(prev));
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleFilterChange = (nextFilter: DeckFilter) => {
    setFilter(nextFilter);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  if (flashcards.length === 0) {
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
        No flashcards were generated for this material.
      </p>
    );
  }

  const activeStatus = activeCard ? statuses[activeCard.id] : undefined;
  const isAllMastered =
    progress.total > 0 && progress.knownCount === progress.total;

  return (
    <div className="space-y-6">
      {/* Progress & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5 flex-1 max-w-md">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700 dark:text-slate-300">
              Deck Mastery
            </span>
            <span className="font-mono tabular-nums text-violet-700 dark:text-violet-300">
              {progress.knownCount}/{progress.total} known · {progress.masteryPercent}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Flashcard mastery progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress.masteryPercent}
            className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
          >
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-teal-500 to-emerald-500 rounded-full transition-all duration-300"
              style={{ width: `${progress.masteryPercent}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter flashcards"
            className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 gap-1"
          >
            {(
              [
                { id: 'all', label: `All (${progress.total})` },
                {
                  id: 'review',
                  label: `Needs Review (${progress.total - progress.knownCount})`,
                },
                { id: 'known', label: `Known (${progress.knownCount})` },
              ] as const
            ).map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFilterChange(opt.id)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
        </div>
      </div>

      {/* Mastery Celebration Banner */}
      {isAllMastered && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-gradient-to-r from-emerald-50 via-teal-50/80 to-indigo-50/60 dark:from-emerald-950/40 dark:via-teal-950/30 dark:to-indigo-950/30 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <p className="text-xs sm:text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Deck mastered — all {progress.total} flashcards marked as Known!
            </p>
          </div>
          <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
        </div>
      )}

      {/* Main 3D Flip Card Stage */}
      {!activeCard ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {filter === 'known'
              ? 'No cards marked as Known yet.'
              : 'All cards are marked as Known.'}
          </p>
          <button
            type="button"
            onClick={() => handleFilterChange('all')}
            className="mt-3 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 cursor-pointer"
          >
            Show All Cards
          </button>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-5">
          {/* Card Header Metadata */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {activeCard.topicTag}
              {activeStatus && (
                <>
                  {' '}
                  ·{' '}
                  <span
                    className={
                      activeStatus === 'known'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }
                  >
                    {activeStatus === 'known' ? 'Known' : 'Needs Review'}
                  </span>
                </>
              )}
            </span>
            <span className="font-mono tabular-nums">
              Card {safeIndex + 1} of {visibleCards.length}
            </span>
          </div>

          {/* 3D Flip Surface */}
          <div className="perspective-1200">
            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              aria-pressed={isFlipped}
              aria-label={
                isFlipped
                  ? `Flashcard back: ${activeCard.back}. Click to flip to question.`
                  : `Flashcard front: ${activeCard.front}. Click to flip to answer.`
              }
              data-testid="flashcard-flip-button"
              className="relative w-full min-h-[265px] sm:min-h-[295px] text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 rounded-2xl"
            >
              <div
                className={`relative w-full min-h-[265px] sm:min-h-[295px] transition-transform duration-500 transform-style-3d ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face (Vivid Indigo/Violet Gradient) */}
                <div className="absolute inset-0 backface-hidden rounded-2xl border border-indigo-200 dark:border-indigo-700/80 bg-gradient-to-br from-indigo-50 via-white to-violet-50 dark:from-indigo-950/70 dark:via-slate-900 dark:to-violet-950/60 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    <span>Question Prompt</span>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
                      <RotateCw className="w-3.5 h-3.5" />
                      Click to flip
                    </span>
                  </div>
                  <p className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug my-auto py-4">
                    <RichInlineText text={activeCard.front} />
                  </p>
                  <span className="text-xs text-indigo-600/80 dark:text-indigo-400/80 font-medium">
                    Reveal answer on back
                  </span>
                </div>

                {/* Back Face (Vibrant Teal/Emerald Gradient) */}
                <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border border-teal-300 dark:border-teal-700/80 bg-gradient-to-br from-teal-50 via-white to-emerald-50 dark:from-teal-950/70 dark:via-slate-900 dark:to-emerald-950/60 shadow-sm p-6 sm:p-8 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-bold text-teal-700 dark:text-teal-400">
                    <span>Answer</span>
                    <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 font-medium">
                      <RotateCw className="w-3.5 h-3.5" />
                      Click to flip back
                    </span>
                  </div>
                  <p className="text-base sm:text-lg text-slate-800 dark:text-slate-100 leading-relaxed my-auto py-4">
                    <RichInlineText text={activeCard.back} />
                  </p>
                  <span className="text-xs text-teal-700/80 dark:text-teal-400/80 font-medium">
                    Grounded in your study material
                  </span>
                </div>
              </div>
            </button>
          </div>

          {/* Interactive Card Jump Strip */}
          {visibleCards.length > 1 && (
            <div
              aria-label="Flashcard deck quick navigation"
              className="flex items-center justify-center gap-1.5 flex-wrap"
            >
              {visibleCards.map((card, idx) => {
                const st = statuses[card.id];
                const isCurrent = idx === safeIndex;
                return (
                  <button
                    key={card.id}
                    type="button"
                    aria-label={`Jump to card ${idx + 1}`}
                    onClick={() => {
                      setIsFlipped(false);
                      setCurrentIndex(idx);
                    }}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      isCurrent ? 'w-7' : 'w-2.5'
                    } ${
                      isCurrent
                        ? 'bg-indigo-600 dark:bg-indigo-400'
                        : st === 'known'
                        ? 'bg-emerald-500 dark:bg-emerald-400'
                        : st === 'review'
                        ? 'bg-amber-500 dark:bg-amber-400'
                        : 'bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
                    }`}
                  />
                );
              })}
            </div>
          )}

          {/* Card Navigation & Mastery Toggle */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous flashcard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next flashcard"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={activeStatus === 'review'}
                onClick={() => onSetCardStatus(activeCard.id, 'review')}
                className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeStatus === 'review'
                    ? 'bg-amber-500 border-amber-500 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-300'
                }`}
              >
                Needs Review
              </button>
              <button
                type="button"
                aria-pressed={activeStatus === 'known'}
                onClick={() => onSetCardStatus(activeCard.id, 'known')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeStatus === 'known'
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 border-emerald-600 text-white shadow-xs'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-teal-400 hover:text-teal-700 dark:hover:text-teal-300'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Mark as Known
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
