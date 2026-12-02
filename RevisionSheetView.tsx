import { useState } from 'react';
import {
  BookOpen,
  Calculator,
  Compass,
  Eye,
  EyeOff,
  HelpCircle,
  Printer,
} from 'lucide-react';
import type { RevisionSheet } from '../types/study';
import { RichInlineText } from './RichInlineText';

interface RevisionSheetViewProps {
  title: string;
  sheet: RevisionSheet;
  onPrint: () => void;
}

export function RevisionSheetView({ title, sheet, onPrint }: RevisionSheetViewProps) {
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({});
  const revealedCount = sheet.examQuestions.filter((_, idx) =>
    Boolean(revealedMap[idx])
  ).length;
  const allRevealed =
    sheet.examQuestions.length > 0 &&
    revealedCount === sheet.examQuestions.length;

  const toggleAllAnswers = () => {
    if (allRevealed) {
      setRevealedMap({});
    } else {
      const next: Record<number, boolean> = {};
      sheet.examQuestions.forEach((_, idx) => {
        next[idx] = true;
      });
      setRevealedMap(next);
    }
  };

  const toggleQuestion = (idx: number) => {
    setRevealedMap((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  return (
    <div className="print-only-sheet space-y-6">
      {/* Header row with Print action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            One-Page Exam Cheat Sheet
          </p>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
            {title}
          </h3>
        </div>

        <button
          type="button"
          onClick={onPrint}
          className="no-print inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          Print / Save as PDF
        </button>
      </div>

      {/* Dense 2-column grid for quick scanning */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Key Definitions */}
        {sheet.definitions.length > 0 && (
          <section className="print-break-inside-avoid rounded-xl border border-indigo-200/80 dark:border-indigo-800/60 p-4 bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-950 print:bg-white print:border-slate-300">
            <h4 className="font-display text-sm font-bold text-indigo-900 dark:text-indigo-300 pb-2 mb-3 border-b border-indigo-200/70 dark:border-indigo-800/50 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Key Definitions</span>
            </h4>
            <dl className="space-y-2.5 text-sm">
              {sheet.definitions.map((item, idx) => (
                <div key={idx} className="leading-snug">
                  <dt className="inline font-semibold text-slate-900 dark:text-slate-100">
                    {item.term}:{' '}
                  </dt>
                  <dd className="inline text-slate-600 dark:text-slate-300">
                    <RichInlineText text={item.definition} />
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Formulas & Critical Facts */}
        {sheet.formulasAndFacts.length > 0 && (
          <section className="print-break-inside-avoid rounded-xl border border-teal-200/80 dark:border-teal-800/60 p-4 bg-gradient-to-br from-teal-50/70 via-white to-emerald-50/40 dark:from-teal-950/30 dark:via-slate-900 dark:to-slate-950 print:bg-white print:border-slate-300">
            <h4 className="font-display text-sm font-bold text-teal-900 dark:text-teal-300 pb-2 mb-3 border-b border-teal-200/70 dark:border-teal-800/50 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Formulas &amp; Critical Facts</span>
            </h4>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {sheet.formulasAndFacts.map((fact, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-snug">
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400 mt-0.5 shrink-0"
                  >
                    &rarr;
                  </span>
                  <span>
                    <RichInlineText text={fact} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Important Concepts */}
      {sheet.coreConcepts.length > 0 && (
        <section className="print-break-inside-avoid rounded-xl border border-violet-200/80 dark:border-violet-800/60 p-4 bg-gradient-to-br from-violet-50/60 via-white to-slate-50 dark:from-violet-950/30 dark:via-slate-900 dark:to-slate-950 print:bg-white print:border-slate-300">
          <h4 className="font-display text-sm font-bold text-violet-900 dark:text-violet-300 pb-2 mb-3 border-b border-violet-200/70 dark:border-violet-800/50 flex items-center gap-2">
            <Compass className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
            <span>Important Concepts</span>
          </h4>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm text-slate-700 dark:text-slate-300">
            {sheet.coreConcepts.map((concept, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-snug">
                <span className="font-mono text-xs font-bold text-violet-600 dark:text-violet-400 tabular-nums mt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>
                  <RichInlineText text={concept} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Likely Exam Questions (Interactive Self-Quiz) */}
      {sheet.examQuestions.length > 0 && (
        <section className="print-break-inside-avoid rounded-xl border border-amber-200/80 dark:border-amber-800/60 p-4 bg-gradient-to-br from-amber-50/60 via-white to-orange-50/30 dark:from-amber-950/25 dark:via-slate-900 dark:to-slate-950 print:bg-white print:border-slate-300">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-amber-200/70 dark:border-amber-800/50">
            <h4 className="font-display text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>Likely Exam Questions</span>
              <span className="no-print font-mono text-xs font-medium text-amber-700/80 dark:text-amber-400/80 tabular-nums">
                ({revealedCount}/{sheet.examQuestions.length} revealed)
              </span>
            </h4>
            <button
              type="button"
              onClick={toggleAllAnswers}
              className="no-print inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-800 border border-amber-200 dark:border-amber-800 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100/70 dark:hover:bg-amber-900/40 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              {allRevealed ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  Hide all answers
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  Reveal all answers
                </>
              )}
            </button>
          </div>

          <ol className="space-y-3 text-sm">
            {sheet.examQuestions.map((item, idx) => {
              const isRevealed = Boolean(revealedMap[idx]);
              return (
                <li
                  key={idx}
                  className="pb-3 last:pb-0 border-b last:border-b-0 border-amber-100 dark:border-slate-800/80"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono text-xs font-bold text-amber-700 dark:text-amber-400 mr-2 tabular-nums">
                        Q{idx + 1}.
                      </span>
                      <RichInlineText text={item.question} />
                    </p>
                    <button
                      type="button"
                      aria-expanded={isRevealed}
                      onClick={() => toggleQuestion(idx)}
                      className="no-print px-2.5 py-1 rounded-md text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      {isRevealed ? 'Hide answer' : 'Show answer'}
                    </button>
                  </div>
                  {isRevealed && (
                    <p className="mt-2 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 rounded-lg px-3 py-2">
                      <span className="font-semibold">Answer key: </span>
                      <RichInlineText text={item.answerHint} />
                    </p>
                  )}
                  <p className="hidden print:block mt-1 text-xs text-slate-600">
                    <span className="font-semibold">Answer key: </span>
                    {item.answerHint}
                  </p>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
