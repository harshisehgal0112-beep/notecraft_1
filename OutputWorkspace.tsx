import { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Check,
  Copy,
  Download,
  FileText,
  Layers,
  ListTree,
  Network,
  Printer,
  Sparkles,
} from 'lucide-react';
import { SAMPLE_DATASETS } from '../data/samples';
import type {
  FlashcardStatus,
  OutputTab,
  SampleDataset,
  StudyKit,
} from '../types/study';
import {
  buildMarkdownFilename,
  formatStudyKitAsMarkdown,
} from '../utils/exportStudyKit';
import { deriveMindMapFromNotes } from '../utils/topicVisuals';
import { FlashcardStudioView } from './FlashcardStudioView';
import { MindMapView } from './MindMapView';
import { RevisionSheetView } from './RevisionSheetView';
import { SmartSummaryView } from './SmartSummaryView';
import { StructuredNotesView } from './StructuredNotesView';

interface OutputWorkspaceProps {
  kit: StudyKit | null;
  activeTab: OutputTab;
  onChangeTab: (tab: OutputTab) => void;
  onSetCardStatus: (cardId: string, status: FlashcardStatus) => void;
  onLoadQuickSample: () => void;
  onLoadSample?: (sample: SampleDataset) => void;
}

const TABS: Array<{
  id: OutputTab;
  label: string;
  icon: typeof ListTree;
  activeClass: string;
  iconActiveClass: string;
}> = [
  {
    id: 'notes',
    label: 'Structured Notes',
    icon: ListTree,
    activeClass:
      'border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/40',
    iconActiveClass: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'summary',
    label: 'Smart Summary',
    icon: FileText,
    activeClass:
      'border-teal-600 text-teal-700 dark:border-teal-400 dark:text-teal-300 bg-teal-50/60 dark:bg-teal-950/40',
    iconActiveClass: 'text-teal-600 dark:text-teal-400',
  },
  {
    id: 'revision',
    label: 'Revision Sheet',
    icon: BookMarked,
    activeClass:
      'border-amber-600 text-amber-800 dark:border-amber-400 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/40',
    iconActiveClass: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'mindmap',
    label: 'Mind Map',
    icon: Network,
    activeClass:
      'border-sky-600 text-sky-700 dark:border-sky-400 dark:text-sky-300 bg-sky-50/70 dark:bg-sky-950/40',
    iconActiveClass: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'flashcards',
    label: 'Interactive Flashcards',
    icon: Layers,
    activeClass:
      'border-violet-600 text-violet-700 dark:border-violet-400 dark:text-violet-300 bg-violet-50/70 dark:bg-violet-950/40',
    iconActiveClass: 'text-violet-600 dark:text-violet-400',
  },
];

const FEATURE_TILES = [
  {
    title: 'Structured Notes',
    desc: 'Topic visuals, takeaways checklist & term highlighter',
    icon: ListTree,
    boxClass:
      'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200/80 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300',
  },
  {
    title: 'Smart Summary',
    desc: 'Switch between TL;DR, Executive & Detailed tiers',
    icon: FileText,
    boxClass:
      'bg-teal-50 dark:bg-teal-950/40 border-teal-200/80 dark:border-teal-800/60 text-teal-700 dark:text-teal-300',
  },
  {
    title: 'Revision Sheet',
    desc: 'Printable cheat sheet with interactive self-quiz',
    icon: BookMarked,
    boxClass:
      'bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800/60 text-amber-700 dark:text-amber-300',
  },
  {
    title: 'Mind Map',
    desc: 'Interactive radial concept web & branch explorer',
    icon: Network,
    boxClass:
      'bg-sky-50 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/60 text-sky-700 dark:text-sky-300',
  },
  {
    title: '3D Flashcards',
    desc: 'Flip cards, shuffle deck & track mastery progress',
    icon: Layers,
    boxClass:
      'bg-violet-50 dark:bg-violet-950/40 border-violet-200/80 dark:border-violet-800/60 text-violet-700 dark:text-violet-300',
  },
];

export function OutputWorkspace({
  kit,
  activeTab,
  onChangeTab,
  onSetCardStatus,
  onLoadQuickSample,
  onLoadSample,
}: OutputWorkspaceProps) {
  const [copied, setCopied] = useState(false);

  if (!kit) {
    return (
      <section
        aria-label="Study kit workspace empty state"
        className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs"
      >
        <div className="p-6 sm:p-8 bg-gradient-to-br from-indigo-50/70 via-white to-teal-50/70 dark:from-indigo-950/40 dark:via-slate-900 dark:to-teal-950/30">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <Sparkles className="w-3.5 h-3.5" />
                <span>5-in-1 Interactive Output Workspace</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Your generated Study Kit will appear here
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Enter a title and paste your study material above—or quick-load a subject dataset—to generate visual notes, tiered summaries, a printable revision sheet, an interactive mind map, and 3D flashcards.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onLoadQuickSample}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white hover:from-emerald-500 hover:to-teal-500 shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                Load Biology Sample
              </button>
              {onLoadSample && (
                <>
                  <button
                    type="button"
                    onClick={() => onLoadSample(SAMPLE_DATASETS[1])}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Try History Sample
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadSample(SAMPLE_DATASETS[2])}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Try Computer Science Sample
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {FEATURE_TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <div
                  key={tile.title}
                  className={`rounded-xl border p-3.5 ${tile.boxClass}`}
                >
                  <div className="flex items-center gap-2 font-display text-xs font-bold">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tile.title}</span>
                  </div>
                  <p className="mt-1 text-xs opacity-90 leading-snug">
                    {tile.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (kit.isInsufficientInput) {
    return (
      <section
        role="alert"
        className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-6"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-base font-semibold text-amber-950 dark:text-amber-200">
              More detail needed for accurate notes
            </h2>
            <p className="mt-1 text-sm text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
              {kit.insufficiencyReason ||
                'The pasted text did not contain enough clear information to generate grounded notes without guessing. Please paste a fuller paragraph or try a sample dataset.'}
            </p>
          </div>
        </div>
      </section>
    );
  }

  const handleCopyMarkdown = async () => {
    const markdown = formatStudyKitAsMarkdown(kit);
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement('textarea');
      el.value = markdown;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadMarkdown = () => {
    const markdown = formatStudyKitAsMarkdown(kit);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildMarkdownFilename(kit.title);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (activeTab !== 'revision') {
      onChangeTab('revision');
      window.setTimeout(() => window.print(), 80);
    } else {
      window.print();
    }
  };

  return (
    <section
      aria-label="Generated study kit workspace"
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs print:border-none"
    >
      {/* Colorful Workspace Header & Export Utilities */}
      <div className="no-print px-5 sm:px-6 pt-5 pb-4 bg-gradient-to-r from-indigo-50/60 via-white to-teal-50/60 dark:from-indigo-950/30 dark:via-slate-900 dark:to-teal-950/30 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
            {kit.title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {kit.mode === 'topic-only' ? 'Topic overview (from title)' : '100% source-grounded'} · {kit.depth} depth · {kit.style} · {kit.structuredNotes.sections.length} sections · {kit.flashcards.length} flashcards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              copied
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy to Clipboard
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            Download .md
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-teal-950/40 hover:border-teal-300 dark:hover:border-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            Print / PDF
          </button>
        </div>
      </div>

      {/* Color-Coded 4-Tab Bar */}
      <div
        role="tablist"
        aria-label="Study kit output formats"
        className="no-print px-4 sm:px-6 bg-slate-50/70 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onChangeTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-semibold border-b-2 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isSelected
                  ? tab.activeClass
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-900/40'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isSelected ? tab.iconActiveClass : ''
                }`}
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Content */}
      <div className="p-5 sm:p-7">
        {activeTab === 'notes' && (
          <StructuredNotesView
            kitId={kit.id}
            topicTitle={kit.title}
            topicImages={kit.topicImages}
            notes={kit.structuredNotes}
          />
        )}
        {activeTab === 'summary' && (
          <SmartSummaryView summary={kit.smartSummary} />
        )}
        {activeTab === 'revision' && (
          <RevisionSheetView
            title={kit.title}
            sheet={kit.revisionSheet}
            onPrint={handlePrint}
          />
        )}
        {activeTab === 'mindmap' && (
          <MindMapView
            kitId={kit.id}
            mindMap={
              kit.mindMap && kit.mindMap.branches.length > 0
                ? kit.mindMap
                : deriveMindMapFromNotes(kit.title, kit.structuredNotes)
            }
          />
        )}
        {activeTab === 'flashcards' && (
          <FlashcardStudioView
            kitId={kit.id}
            flashcards={kit.flashcards}
            statuses={kit.flashcardStatuses}
            onSetCardStatus={onSetCardStatus}
          />
        )}
      </div>
    </section>
  );
}
