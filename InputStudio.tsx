import { useMemo } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Cpu,
  Eraser,
  Landmark,
  Leaf,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_DATASETS } from '../data/samples';
import type { DepthOption, SampleDataset, StyleOption } from '../types/study';
import { computeContextMetrics, GEMINI_CONTEXT_WINDOW_TOKENS } from '../utils/textMetrics';
import { StudioImage } from './StudioImage';

interface InputStudioProps {
  title: string;
  sourceText: string;
  depth: DepthOption;
  style: StyleOption;
  customRefinement: string;
  isGenerating: boolean;
  hasActiveKit: boolean;
  validationError: string | null;
  canOfferTopicMode: boolean;
  heroImageSrc?: string;
  onChangeTitle: (value: string) => void;
  onChangeSourceText: (value: string) => void;
  onChangeDepth: (value: DepthOption) => void;
  onChangeStyle: (value: StyleOption) => void;
  onChangeCustomRefinement: (value: string) => void;
  onLoadSample: (sample: SampleDataset) => void;
  onClearAll: () => void;
  onGenerate: () => void;
  onGenerateFromTopic: () => void;
}

const DEPTH_OPTIONS: Array<{
  id: DepthOption;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'concise',
    label: 'Concise',
    activeClass:
      'bg-gradient-to-r from-teal-500 to-emerald-500 text-white shadow-xs',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    activeClass:
      'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs',
  },
  {
    id: 'comprehensive',
    label: 'Comprehensive',
    activeClass:
      'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-xs',
  },
];

const STYLE_OPTIONS: Array<{
  id: StyleOption;
  label: string;
  activeClass: string;
}> = [
  {
    id: 'exam-prep',
    label: 'Exam Prep',
    activeClass:
      'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs',
  },
  {
    id: 'beginner-friendly',
    label: 'Beginner-Friendly',
    activeClass:
      'bg-gradient-to-r from-teal-500 to-cyan-600 text-white shadow-xs',
  },
  {
    id: 'academic',
    label: 'Academic',
    activeClass:
      'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-xs',
  },
  {
    id: 'bullet-first',
    label: 'Bullet-First',
    activeClass:
      'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs',
  },
];

const THEME_STYLES: Record<
  SampleDataset['accentTheme'],
  {
    card: string;
    selected: string;
    labelText: string;
    gradientFallback: string;
    Icon: typeof Leaf;
  }
> = {
  emerald: {
    card: 'border-emerald-200/80 dark:border-emerald-800/60 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/70 dark:from-emerald-950/40 dark:via-slate-900 dark:to-teal-950/30 hover:border-emerald-400 dark:hover:border-emerald-600',
    selected:
      'ring-2 ring-emerald-500 border-emerald-500 dark:border-emerald-400 shadow-md',
    labelText: 'text-emerald-700 dark:text-emerald-300',
    gradientFallback: 'from-emerald-400/25 via-teal-400/20 to-cyan-400/20',
    Icon: Leaf,
  },
  amber: {
    card: 'border-amber-200/80 dark:border-amber-800/60 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/70 dark:from-amber-950/40 dark:via-slate-900 dark:to-orange-950/30 hover:border-amber-400 dark:hover:border-amber-600',
    selected:
      'ring-2 ring-amber-500 border-amber-500 dark:border-amber-400 shadow-md',
    labelText: 'text-amber-700 dark:text-amber-300',
    gradientFallback: 'from-amber-400/25 via-orange-400/20 to-rose-400/20',
    Icon: Landmark,
  },
  indigo: {
    card: 'border-indigo-200/80 dark:border-indigo-800/60 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70 dark:from-indigo-950/40 dark:via-slate-900 dark:to-violet-950/30 hover:border-indigo-400 dark:hover:border-indigo-600',
    selected:
      'ring-2 ring-indigo-500 border-indigo-500 dark:border-indigo-400 shadow-md',
    labelText: 'text-indigo-700 dark:text-indigo-300',
    gradientFallback: 'from-indigo-400/25 via-violet-400/20 to-sky-400/20',
    Icon: Cpu,
  },
};

export function InputStudio({
  title,
  sourceText,
  depth,
  style,
  customRefinement,
  isGenerating,
  hasActiveKit,
  validationError,
  canOfferTopicMode,
  heroImageSrc = '/src/assets/images/hero_study_studio_1795688283859.jpg',
  onChangeTitle,
  onChangeSourceText,
  onChangeDepth,
  onChangeStyle,
  onChangeCustomRefinement,
  onLoadSample,
  onClearAll,
  onGenerate,
  onGenerateFromTopic,
}: InputStudioProps) {
  const metrics = useMemo(() => computeContextMetrics(sourceText), [sourceText]);

  const progressWidth = Math.max(
    metrics.estimatedTokens > 0 ? 2 : 0,
    Math.min(100, metrics.contextPercent)
  );

  const barColorClass =
    metrics.contextPercent >= 85
      ? 'bg-gradient-to-r from-amber-500 to-rose-500'
      : 'bg-gradient-to-r from-indigo-500 via-teal-500 to-emerald-500';

  return (
    <section
      aria-label="Study material input"
      className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Colorful Hero Studio Banner */}
      <div className="relative p-5 sm:p-6 bg-gradient-to-br from-indigo-50 via-teal-50/70 to-amber-50/70 dark:from-indigo-950/60 dark:via-slate-900 dark:to-teal-950/40 border-b border-slate-200/80 dark:border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide uppercase text-indigo-700 dark:text-indigo-300">
              <BookOpen className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Interactive Study Studio</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
              Source Material{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 dark:from-indigo-400 dark:via-violet-400 dark:to-teal-400 bg-clip-text text-transparent">
                Studio
              </span>
            </h1>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed max-w-xl">
              Paste a textbook chapter, lecture notes, or enter any topic title to build color-coded notes, tiered summaries, printable cheat sheets, and 3D flashcards.
            </p>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              4 study formats · Live 1M context meter · Interactive self-quiz &amp; flashcards
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="group relative aspect-video rounded-xl overflow-hidden border border-white/80 dark:border-slate-700/80 shadow-md bg-slate-100 dark:bg-slate-800">
              <StudioImage
                src={heroImageSrc}
                alt="Vibrant study studio desk illustration with glowing notebooks, geometric cards, and knowledge icons"
                fallbackLabel="NoteCraft Study Studio"
                gradientClass="from-indigo-500/25 via-teal-500/20 to-amber-500/25"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="p-5 sm:p-6 space-y-5">
        {/* Visual Sample Cards */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              Try a Visual Sample
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Click any subject card to load immediately
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SAMPLE_DATASETS.map((sample) => {
              const theme = THEME_STYLES[sample.accentTheme];
              const Icon = theme.Icon;
              const isSelected = title.trim() === sample.title;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onLoadSample(sample)}
                  aria-label={sample.subject}
                  aria-pressed={isSelected}
                  className={`group text-left rounded-xl border overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${theme.card} ${
                    isSelected ? theme.selected : ''
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800 relative">
                    <StudioImage
                      src={sample.coverImage}
                      alt={`${sample.subject}: ${sample.title}`}
                      fallbackLabel={sample.subject}
                      gradientClass={theme.gradientFallback}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-bold ${theme.labelText}`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        {sample.subject}
                      </span>
                      {isSelected && (
                        <Check className={`w-3.5 h-3.5 shrink-0 ${theme.labelText}`} />
                      )}
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300 line-clamp-1">
                      {sample.title}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Title & Raw Material Inputs */}
        <div className="space-y-4 pt-1 border-t border-slate-200/80 dark:border-slate-800">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="study-title-input"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Topic or Chapter Title
              </label>
              {(title || sourceText) && (
                <button
                  type="button"
                  onClick={onClearAll}
                  className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
            <input
              id="study-title-input"
              type="text"
              value={title}
              onChange={(e) => onChangeTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isGenerating) {
                  e.preventDefault();
                  onGenerate();
                }
              }}
              placeholder="e.g., Cellular Respiration - Chapter 4"
              className="w-full px-3.5 py-2.5 text-sm sm:text-base rounded-xl bg-slate-50/80 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 transition-colors"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="study-source-textarea"
                className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
              >
                Raw Study Material
              </label>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                <span>{metrics.wordCount.toLocaleString()} words</span>
                <span aria-hidden="true">·</span>
                <span>~{metrics.estimatedTokens.toLocaleString()} tokens</span>
                <span aria-hidden="true">·</span>
                <span>
                  {metrics.contextPercentFormatted} of{' '}
                  {(GEMINI_CONTEXT_WINDOW_TOKENS / 1_000_000).toFixed(0)}M window
                </span>
              </div>
            </div>

            <textarea
              id="study-source-textarea"
              rows={7}
              value={sourceText}
              onChange={(e) => onChangeSourceText(e.target.value)}
              placeholder="Paste lecture notes, textbook chapters, or research articles here..."
              className="w-full px-3.5 py-3 text-sm leading-relaxed rounded-xl bg-slate-50/80 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 resize-y min-h-[160px] transition-colors"
            />

            {/* Live Context Window Tracker Bar */}
            <div className="mt-2 flex items-center gap-3">
              <div
                className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                role="progressbar"
                aria-label="Gemini context window utilization"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Number(metrics.contextPercent.toFixed(2))}
              >
                <div
                  className={`h-full transition-all duration-200 rounded-full ${barColorClass}`}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
                {metrics.capacityLabel}
              </span>
            </div>
          </div>

          {/* Prompt Refinement Controls */}
          <div className="pt-1 grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Depth segmented control */}
            <div>
              <span
                id="depth-label"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Output Depth
              </span>
              <div
                role="group"
                aria-labelledby="depth-label"
                className="inline-flex w-full sm:w-auto p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70 gap-1"
              >
                {DEPTH_OPTIONS.map((opt) => {
                  const active = depth === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeDepth(opt.id)}
                      className={`flex-1 sm:flex-initial px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? opt.activeClass
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Style segmented control */}
            <div>
              <span
                id="style-label"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Study Style
              </span>
              <div
                role="group"
                aria-labelledby="style-label"
                className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70"
              >
                {STYLE_OPTIONS.map((opt) => {
                  const active = style === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onChangeStyle(opt.id)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? opt.activeClass
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Custom Refinement Input + Primary Generate CTA */}
          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
            <div className="flex-1">
              <label
                htmlFor="custom-refinement-input"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5"
              >
                Custom Refinement (optional)
              </label>
              <input
                id="custom-refinement-input"
                type="text"
                value={customRefinement}
                onChange={(e) => onChangeCustomRefinement(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !isGenerating) {
                    e.preventDefault();
                    onGenerate();
                  }
                }}
                placeholder='e.g., "Focus more on dates and formulas" or "Simplify technical jargon"'
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-slate-50/80 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
              />
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={onGenerate}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 hover:from-indigo-500 hover:via-violet-500 hover:to-teal-500 text-white shadow-sm hover:shadow-md active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              {hasActiveKit ? (
                <RotateCcw className="w-4 h-4 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isGenerating
                  ? 'Generating...'
                  : hasActiveKit
                  ? 'Regenerate Study Kit'
                  : 'Generate Study Kit'}
              </span>
            </button>
          </div>

          {/* Inline Grounding / Validation Notice */}
          {validationError && (
            <div
              role="alert"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50/70 dark:from-amber-950/50 dark:to-orange-950/30 border border-amber-200 dark:border-amber-800/80 text-sm text-amber-900 dark:text-amber-200"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>{validationError}</span>
              </div>
              {canOfferTopicMode && (
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={onGenerateFromTopic}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 text-white hover:from-amber-500 hover:to-orange-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center shadow-xs"
                >
                  Generate from Topic Title
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
