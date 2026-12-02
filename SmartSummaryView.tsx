import { useState } from 'react';
import { BookOpen, Clock, FileText, Zap } from 'lucide-react';
import type { SmartSummary, SummaryLength } from '../types/study';
import { countWords } from '../utils/textMetrics';
import { RichInlineText } from './RichInlineText';

interface SmartSummaryViewProps {
  summary: SmartSummary;
}

const LENGTH_OPTIONS: Array<{
  id: SummaryLength;
  label: string;
  subtitle: string;
  icon: typeof Zap;
  activeCardClass: string;
  badgeClass: string;
  readingSurfaceClass: string;
}> = [
  {
    id: 'tldr',
    label: 'TL;DR (3 sentences)',
    subtitle: 'Fastest core takeaway',
    icon: Zap,
    activeCardClass:
      'border-teal-400 dark:border-teal-600 bg-gradient-to-br from-teal-50 to-emerald-50/70 dark:from-teal-950/50 dark:to-emerald-950/30 ring-1 ring-teal-400/50',
    badgeClass: 'text-teal-700 dark:text-teal-300',
    readingSurfaceClass:
      'border-teal-200/80 dark:border-teal-800/60 bg-gradient-to-br from-teal-50/40 via-white to-emerald-50/30 dark:from-teal-950/20 dark:via-slate-900 dark:to-slate-900',
  },
  {
    id: 'executive',
    label: 'Executive Summary',
    subtitle: 'Single cohesive paragraph',
    icon: FileText,
    activeCardClass:
      'border-indigo-400 dark:border-indigo-600 bg-gradient-to-br from-indigo-50 to-blue-50/70 dark:from-indigo-950/50 dark:to-blue-950/30 ring-1 ring-indigo-400/50',
    badgeClass: 'text-indigo-700 dark:text-indigo-300',
    readingSurfaceClass:
      'border-indigo-200/80 dark:border-indigo-800/60 bg-gradient-to-br from-indigo-50/40 via-white to-blue-50/30 dark:from-indigo-950/20 dark:via-slate-900 dark:to-slate-900',
  },
  {
    id: 'detailed',
    label: 'Detailed Overview',
    subtitle: 'Full-document synthesis',
    icon: BookOpen,
    activeCardClass:
      'border-violet-400 dark:border-violet-600 bg-gradient-to-br from-violet-50 to-fuchsia-50/70 dark:from-violet-950/50 dark:to-fuchsia-950/30 ring-1 ring-violet-400/50',
    badgeClass: 'text-violet-700 dark:text-violet-300',
    readingSurfaceClass:
      'border-violet-200/80 dark:border-violet-800/60 bg-gradient-to-br from-violet-50/40 via-white to-fuchsia-50/30 dark:from-violet-950/20 dark:via-slate-900 dark:to-slate-900',
  },
];

export function SmartSummaryView({ summary }: SmartSummaryViewProps) {
  const [length, setLength] = useState<SummaryLength>('executive');

  const activeText = summary[length];
  const activeMeta = LENGTH_OPTIONS.find((o) => o.id === length) ?? LENGTH_OPTIONS[1];
  const paragraphs = activeText.split(/\n+/).filter((p) => p.trim().length > 0);
  const activeWordCount = countWords(activeText);
  const readSeconds = Math.max(5, Math.round((activeWordCount / 220) * 60));

  return (
    <div className="space-y-6">
      {/* Interactive Tier Selector Cards */}
      <div
        role="group"
        aria-label="Summary length"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        {LENGTH_OPTIONS.map((opt) => {
          const active = length === opt.id;
          const Icon = opt.icon;
          const words = countWords(summary[opt.id]);
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => setLength(opt.id)}
              className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                active
                  ? opt.activeCardClass
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                    active ? opt.badgeClass : 'text-slate-800 dark:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {opt.label}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {words}w
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {opt.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Reading Card */}
      <div className={`rounded-2xl border p-5 sm:p-6 ${activeMeta.readingSurfaceClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-200/80 dark:border-slate-800">
          <h3 className={`font-display text-base font-bold ${activeMeta.badgeClass}`}>
            {activeMeta.label}
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            {activeWordCount} words · ~{readSeconds}s read
          </span>
        </div>

        <div className="max-w-[72ch] space-y-4 text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
          {paragraphs.map((para, idx) => (
            <p key={idx}>
              <RichInlineText text={para} />
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
