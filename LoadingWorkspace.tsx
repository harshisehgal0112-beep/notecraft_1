import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

const STEPS = [
  { id: 0, label: 'Analyzing text...' },
  { id: 1, label: 'Structuring notes, visuals & mind map...' },
  { id: 2, label: 'Building flashcards...' },
];

export function LoadingWorkspace() {
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setActiveStep(1), 3500);
    const t2 = window.setTimeout(() => setActiveStep(2), 9000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <section
      aria-live="polite"
      aria-label="Generating study kit"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="font-display text-lg font-bold bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 dark:from-indigo-400 dark:via-violet-400 dark:to-teal-400 bg-clip-text text-transparent">
            Crafting your study kit
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Synthesizing notes, summaries, cheat sheet, and flashcards strictly from your source text.
          </p>
        </div>
      </div>

      {/* Step progress list */}
      <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-6">
        {STEPS.map((step, idx) => {
          const isComplete = idx < activeStep;
          const isCurrent = idx === activeStep;
          return (
            <li
              key={step.id}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                isCurrent
                  ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
                  : isComplete
                  ? 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300'
                  : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {isComplete ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin" />
              ) : (
                <span className="w-4 h-4 shrink-0 flex items-center justify-center text-xs font-mono">
                  {idx + 1}
                </span>
              )}
              <span className="truncate">{step.label}</span>
            </li>
          );
        })}
      </ol>

      {/* Content skeleton placeholders */}
      <div className="space-y-5 animate-pulse" aria-hidden="true">
        <div className="space-y-2.5">
          <div className="h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-3.5 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-3.5 w-11/12 rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-3.5 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
          <div className="h-28 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
        </div>
      </div>
    </section>
  );
}
