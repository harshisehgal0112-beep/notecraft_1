import type { OutputTab } from '../types/study';

interface HeaderProps {
  hasActiveKit: boolean;
  activeTab: OutputTab;
  onSelectSection: (target: 'studio' | OutputTab) => void;
  onNewStudyKit: () => void;
}

export function Header({
  hasActiveKit,
  activeTab,
  onSelectSection,
  onNewStudyKit,
}: HeaderProps) {
  const navItems: Array<{ id: 'studio' | OutputTab; label: string; disabled?: boolean }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'notes', label: 'Structured Notes', disabled: !hasActiveKit },
    { id: 'summary', label: 'Smart Summary', disabled: !hasActiveKit },
    { id: 'revision', label: 'Revision Sheet', disabled: !hasActiveKit },
    { id: 'mindmap', label: 'Mind Map', disabled: !hasActiveKit },
    { id: 'flashcards', label: 'Flashcards', disabled: !hasActiveKit },
  ];

  return (
    <header className="no-print sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('studio');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          NoteCraft{' '}
          <span className="bg-gradient-to-r from-indigo-600 to-teal-500 dark:from-indigo-400 dark:to-teal-400 bg-clip-text text-transparent">
            AI
          </span>
        </a>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Workspace sections"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive =
              item.id !== 'studio' && hasActiveKit && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => onSelectSection(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600 ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewStudyKit}
            className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            New Study Kit
          </button>
        </div>
      </div>
    </header>
  );
}
