import { useEffect, useMemo, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  RotateCcw,
  Search,
  Square,
  X,
} from 'lucide-react';
import type { StudyKit, TopicImage } from '../types/study';
import { buildFallbackTopicVisuals } from '../utils/topicVisuals';
import { RichInlineText } from './RichInlineText';
import { TopicVisualGallery } from './TopicVisualGallery';

interface StructuredNotesViewProps {
  kitId?: string;
  topicTitle?: string;
  topicImages?: TopicImage[];
  notes: StudyKit['structuredNotes'];
}

const SECTION_THEMES = [
  {
    badge:
      'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
    subDot: 'bg-teal-500 dark:bg-teal-400',
    cardHover: 'hover:border-indigo-200 dark:hover:border-indigo-800/80',
  },
  {
    badge:
      'bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300 border-teal-200 dark:border-teal-800',
    dot: 'bg-teal-500 dark:bg-teal-400',
    subDot: 'bg-indigo-500 dark:bg-indigo-400',
    cardHover: 'hover:border-teal-200 dark:hover:border-teal-800/80',
  },
  {
    badge:
      'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300 border-violet-200 dark:border-violet-800',
    dot: 'bg-violet-500 dark:bg-violet-400',
    subDot: 'bg-amber-500 dark:bg-amber-400',
    cardHover: 'hover:border-violet-200 dark:hover:border-violet-800/80',
  },
  {
    badge:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    dot: 'bg-amber-500 dark:bg-amber-400',
    subDot: 'bg-rose-500 dark:bg-rose-400',
    cardHover: 'hover:border-amber-200 dark:hover:border-amber-800/80',
  },
  {
    badge:
      'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border-rose-200 dark:border-rose-800',
    dot: 'bg-rose-500 dark:bg-rose-400',
    subDot: 'bg-teal-500 dark:bg-teal-400',
    cardHover: 'hover:border-rose-200 dark:hover:border-rose-800/80',
  },
];

export function StructuredNotesView({
  kitId,
  topicTitle,
  topicImages,
  notes,
}: StructuredNotesViewProps) {
  const [checkedTakeaways, setCheckedTakeaways] = useState<Record<number, boolean>>({});
  const [filterQuery, setFilterQuery] = useState('');
  const [collapsedMap, setCollapsedMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    setCheckedTakeaways({});
    setFilterQuery('');
    setCollapsedMap({});
  }, [kitId, notes]);

  const checkedCount = notes.keyTakeaways.filter((_, idx) =>
    Boolean(checkedTakeaways[idx])
  ).length;
  const totalTakeaways = notes.keyTakeaways.length;
  const takeawayPercent =
    totalTakeaways === 0 ? 0 : Math.round((checkedCount / totalTakeaways) * 100);

  const toggleTakeaway = (idx: number) => {
    setCheckedTakeaways((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const toggleSection = (idx: number) => {
    setCollapsedMap((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const normalizedQuery = filterQuery.trim().toLowerCase();

  const resolvedTopicImages = useMemo<TopicImage[]>(() => {
    if (topicImages && topicImages.length > 0) {
      return topicImages;
    }
    return buildFallbackTopicVisuals(topicTitle || 'Study Topic', notes);
  }, [topicImages, topicTitle, notes]);

  const filteredSections = useMemo(() => {
    if (!normalizedQuery) {
      return notes.sections.map((section, idx) => ({ section, originalIdx: idx }));
    }
    return notes.sections
      .map((section, idx) => ({ section, originalIdx: idx }))
      .filter(({ section }) => {
        if (section.heading.toLowerCase().includes(normalizedQuery)) return true;
        if (section.overview.toLowerCase().includes(normalizedQuery)) return true;
        if (
          section.keyPoints.some((p) =>
            p.toLowerCase().includes(normalizedQuery)
          )
        ) {
          return true;
        }
        if (
          section.subsections?.some(
            (sub) =>
              sub.subheading.toLowerCase().includes(normalizedQuery) ||
              sub.bullets.some((b) => b.toLowerCase().includes(normalizedQuery))
          )
        ) {
          return true;
        }
        return false;
      });
  }, [notes.sections, normalizedQuery]);

  return (
    <div className="space-y-7">
      {/* Interactive Key Takeaways Checklist Callout Box */}
      {notes.keyTakeaways.length > 0 && (
        <div className="rounded-xl bg-gradient-to-br from-indigo-50/90 via-violet-50/60 to-teal-50/80 dark:from-indigo-950/40 dark:via-slate-900 dark:to-teal-950/30 border border-indigo-200/80 dark:border-indigo-800/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300">
                <Lightbulb className="w-4 h-4 shrink-0" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-indigo-950 dark:text-indigo-200">
                  Key Takeaways Checklist
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Click each takeaway as you master it
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold tabular-nums text-indigo-700 dark:text-indigo-300">
                {checkedCount}/{totalTakeaways} reviewed
              </span>
              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setCheckedTakeaways({})}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-indigo-700 dark:text-slate-400 dark:hover:text-indigo-300 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="h-1.5 w-full rounded-full bg-white/80 dark:bg-slate-800 overflow-hidden mb-3.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-teal-500 transition-all duration-300"
              style={{ width: `${takeawayPercent}%` }}
            />
          </div>

          <ul className="space-y-2 text-sm">
            {notes.keyTakeaways.map((item, idx) => {
              const checked = Boolean(checkedTakeaways[idx]);
              return (
                <li key={idx}>
                  <button
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleTakeaway(idx)}
                    className={`w-full text-left flex items-start gap-2.5 px-3 py-2 rounded-lg border transition-all cursor-pointer ${
                      checked
                        ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-slate-600 dark:text-slate-400 line-through decoration-emerald-500/60'
                        : 'bg-white/75 dark:bg-slate-900/60 border-white/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 mt-0.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 mt-0.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
                    )}
                    <span className="leading-relaxed">
                      <RichInlineText text={item} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Topic Visuals & Concept Diagrams */}
      {resolvedTopicImages.length > 0 && (
        <TopicVisualGallery topicTitle={topicTitle} images={resolvedTopicImages} />
      )}

      {/* Interactive Filter & Expand/Collapse Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="notes-filter-input" className="sr-only">
            Filter note sections by keyword
          </label>
          <input
            id="notes-filter-input"
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter sections by keyword or concept..."
            className="w-full pl-8 pr-8 py-2 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
          {filterQuery && (
            <button
              type="button"
              aria-label="Clear section filter"
              onClick={() => setFilterQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono tabular-nums">
            Showing {filteredSections.length} of {notes.sections.length} sections
          </span>
        </div>
      </div>

      {/* Hierarchical Colorful Note Sections */}
      {filteredSections.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No sections match &ldquo;{filterQuery}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => setFilterQuery('')}
            className="mt-3 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
          >
            Show All Sections
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSections.map(({ section, originalIdx }) => {
            const theme = SECTION_THEMES[originalIdx % SECTION_THEMES.length];
            const isCollapsed = Boolean(collapsedMap[originalIdx]);
            return (
              <article
                key={originalIdx}
                className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/30 p-4 sm:p-5 transition-colors ${theme.cardHover}`}
              >
                <button
                  type="button"
                  aria-expanded={!isCollapsed}
                  onClick={() => toggleSection(originalIdx)}
                  className="w-full text-left flex items-center justify-between gap-3 cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono text-xs font-bold px-2 py-1 rounded-lg border tabular-nums shrink-0 ${theme.badge}`}
                    >
                      {String(originalIdx + 1).padStart(2, '0')}
                    </span>
                    <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                      {section.heading}
                    </h3>
                  </div>
                  <span className="text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200 shrink-0">
                    {isCollapsed ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {!isCollapsed && (
                  <div className="mt-3.5 pl-0 sm:pl-1">
                    {section.overview && (
                      <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-[72ch] mb-3">
                        <RichInlineText text={section.overview} />
                      </p>
                    )}

                    {section.keyPoints.length > 0 && (
                      <ul className="space-y-2 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed max-w-[72ch]">
                        {section.keyPoints.map((point, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${theme.dot}`}
                            />
                            <span>
                              <RichInlineText text={point} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {section.subsections && section.subsections.length > 0 && (
                      <div className="mt-4 pl-4 sm:pl-5 space-y-4 border-l border-slate-200 dark:border-slate-800">
                        {section.subsections.map((sub, sIdx) => (
                          <div key={sIdx}>
                            <h4 className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
                              {sub.subheading}
                            </h4>
                            <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[70ch]">
                              {sub.bullets.map((bullet, bIdx) => (
                                <li key={bIdx} className="flex items-start gap-2">
                                  <span
                                    aria-hidden="true"
                                    className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${theme.subDot}`}
                                  />
                                  <span>
                                    <RichInlineText text={bullet} />
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
