import { useMemo, useState } from 'react';
import { BookOpen, Search, Trash2, X } from 'lucide-react';
import type { StudyKit } from '../types/study';

interface HistorySidebarProps {
  history: StudyKit[];
  activeKitId: string | null;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectKit: (kit: StudyKit) => void;
  onDeleteKit: (id: string) => void;
}

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Saved';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function HistorySidebar({
  history,
  activeKitId,
  isOpenMobile,
  onCloseMobile,
  onSelectKit,
  onDeleteKit,
}: HistorySidebarProps) {
  const [query, setQuery] = useState('');

  const filteredHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return history;
    return history.filter((item) => item.title.toLowerCase().includes(q));
  }, [history, query]);

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="px-4 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
            Saved Study Kits
          </h2>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {history.length}
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close history sidebar"
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div className="p-3 border-b border-slate-200/80 dark:border-slate-800">
          <label htmlFor="history-search" className="sr-only">
            Search saved study kits
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="history-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {history.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No saved kits yet
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Generated study kits are automatically saved locally by title so you can switch back anytime.
            </p>
          </div>
        ) : filteredHistory.length === 0 ? (
          <p className="px-3 py-6 text-xs text-center text-slate-500 dark:text-slate-400">
            No study kits match &ldquo;{query}&rdquo;.
          </p>
        ) : (
          filteredHistory.map((kit) => {
            const isSelected = kit.id === activeKitId;
            return (
              <div
                key={kit.id}
                className={`group flex items-start justify-between gap-2 rounded-lg p-2.5 transition-colors border ${
                  isSelected
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800'
                    : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectKit(kit);
                    onCloseMobile();
                  }}
                  className="flex-1 text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-600 rounded"
                >
                  <p
                    className={`text-sm font-medium truncate ${
                      isSelected
                        ? 'text-indigo-700 dark:text-indigo-300'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {kit.title}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {kit.sourceWordCount} words · {kit.flashcards.length} cards · {formatRelativeDate(kit.updatedAt)}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteKit(kit.id)}
                  aria-label={`Delete '${kit.title}'`}
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 opacity-70 group-hover:opacity-100 focus-visible:opacity-100 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Study kit history"
        className="no-print hidden lg:block w-[270px] shrink-0"
      >
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{content}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Close history overlay"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
          />
          <aside
            aria-label="Mobile study kit history"
            className="relative z-10 w-80 max-w-[85vw] h-full shadow-xl"
          >
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
