import { useEffect, useRef, useState } from 'react';
import { History, Moon, Sun } from 'lucide-react';
import { Header } from './components/Header';
import { HistorySidebar } from './components/HistorySidebar';
import { InputStudio } from './components/InputStudio';
import { LoadingWorkspace } from './components/LoadingWorkspace';
import { OutputWorkspace } from './components/OutputWorkspace';
import { SAMPLE_DATASETS } from './data/samples';
import type {
  DepthOption,
  FlashcardStatus,
  GenerateStudyKitResponse,
  GenerationMode,
  OutputTab,
  SampleDataset,
  StudyKit,
  StyleOption,
} from './types/study';
import {
  computeContextMetrics,
  MIN_MEANINGFUL_CHARS,
  MIN_MEANINGFUL_WORDS,
  validateStudyInput,
} from './utils/textMetrics';

const STORAGE_HISTORY_KEY = 'notecraft-ai-history-v1';
const STORAGE_THEME_KEY = 'notecraft-ai-theme-v1';

function loadInitialHistory(): StudyKit[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudyKit[]) : [];
  } catch {
    return [];
  }
}

function loadInitialDarkMode(): boolean {
  try {
    const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(loadInitialDarkMode);
  const [history, setHistory] = useState<StudyKit[]>(loadInitialHistory);
  const [activeKitId, setActiveKitId] = useState<string | null>(() => {
    const initial = loadInitialHistory();
    return initial[0]?.id ?? null;
  });

  const initialKit = history.find((k) => k.id === activeKitId) ?? null;

  const [title, setTitle] = useState<string>(initialKit?.title ?? '');
  const [sourceText, setSourceText] = useState<string>(initialKit?.sourceText ?? '');
  const [depth, setDepth] = useState<DepthOption>(initialKit?.depth ?? 'balanced');
  const [style, setStyle] = useState<StyleOption>(initialKit?.style ?? 'exam-prep');
  const [customRefinement, setCustomRefinement] = useState<string>(
    initialKit?.customRefinement ?? ''
  );

  const [activeTab, setActiveTab] = useState<OutputTab>('notes');
  const [isGenerating, setIsGenerating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [canOfferTopicMode, setCanOfferTopicMode] = useState(false);
  const [isMobileHistoryOpen, setIsMobileHistoryOpen] = useState(false);

  const outputRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLDivElement | null>(null);

  const activeKit = history.find((k) => k.id === activeKitId) ?? null;

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  // Persist history in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const handleSelectKit = (kit: StudyKit) => {
    setActiveKitId(kit.id);
    setTitle(kit.title);
    setSourceText(kit.sourceText);
    setDepth(kit.depth);
    setStyle(kit.style);
    setCustomRefinement(kit.customRefinement);
    setValidationError(null);
  };

  const handleDeleteKit = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (activeKitId === id) {
        setActiveKitId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleNewStudyKit = () => {
    setActiveKitId(null);
    setTitle('');
    setSourceText('');
    setCustomRefinement('');
    setValidationError(null);
    setActiveTab('notes');
    titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLoadSample = (sample: SampleDataset) => {
    setActiveKitId(null);
    setTitle(sample.title);
    setSourceText(sample.sourceText);
    setValidationError(null);
    setCanOfferTopicMode(false);
  };

  const handleClearAll = () => {
    setTitle('');
    setSourceText('');
    setCustomRefinement('');
    setValidationError(null);
    setCanOfferTopicMode(false);
  };

  const handleGenerate = async (requestedMode?: GenerationMode) => {
    const cleanSource = sourceText.trim();
    const inputMetrics = computeContextMetrics(cleanSource);
    const mode: GenerationMode =
      requestedMode ??
      (cleanSource.length >= MIN_MEANINGFUL_CHARS &&
      inputMetrics.wordCount >= MIN_MEANINGFUL_WORDS
        ? 'source-grounded'
        : 'topic-only');

    const validation = validateStudyInput(title, sourceText, mode);
    if (!validation.valid) {
      setValidationError(validation.reason ?? 'Please check your input and try again.');
      setCanOfferTopicMode(Boolean(validation.canOfferTopicMode));
      return;
    }

    setValidationError(null);
    setCanOfferTopicMode(false);
    setIsGenerating(true);

    try {
      const requestBody = JSON.stringify({
        title: title.trim(),
        sourceText: cleanSource,
        depth,
        style,
        mode,
        customRefinement: customRefinement.trim(),
      });

      const sendGenerateRequest = async (): Promise<Response> =>
        fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        });

      let response: Response;
      try {
        response = await sendGenerateRequest();
        if (response.status === 502 || response.status === 504) {
          await new Promise((r) => setTimeout(r, 1200));
          response = await sendGenerateRequest();
        }
      } catch (networkErr) {
        // Retry once after a short pause in case the server was waking up or restarting
        await new Promise((r) => setTimeout(r, 1200));
        try {
          response = await sendGenerateRequest();
        } catch {
          throw networkErr;
        }
      }

      const rawText = await response.text();
      const trimmedText = rawText.trim();
      let payload: (GenerateStudyKitResponse | { error?: string }) | null = null;
      if (trimmedText) {
        try {
          payload = JSON.parse(trimmedText) as
            | GenerateStudyKitResponse
            | { error?: string };
        } catch {
          payload = null;
        }
      }

      if (!response.ok) {
        const serverMsg =
          payload && 'error' in payload && payload.error ? payload.error : '';
        if (serverMsg) {
          setValidationError(serverMsg);
          return;
        }
        if (response.status === 502 || response.status === 504) {
          setValidationError(
            'The request timed out while waiting for AI generation. Please try again or choose Concise depth.'
          );
          return;
        }
        setValidationError(
          `Generation failed (HTTP ${response.status}). Please try again.`
        );
        return;
      }

      if (!payload) {
        setValidationError(
          'Received an incomplete response from the server. Please try again.'
        );
        return;
      }

      if ('error' in payload && payload.error) {
        setValidationError(payload.error);
        return;
      }

      const data = payload as GenerateStudyKitResponse;
      const metrics = computeContextMetrics(sourceText);
      const nowIso = new Date().toISOString();
      const kitId =
        activeKit && activeKit.title.trim().toLowerCase() === title.trim().toLowerCase()
          ? activeKit.id
          : `kit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const flashcardsWithIds = (data.flashcards ?? []).map((card, idx) => ({
        id: `${kitId}-card-${idx}`,
        front: card.front,
        back: card.back,
        topicTag: card.topicTag || 'Core Concept',
      }));

      const newKit: StudyKit = {
        id: kitId,
        title: title.trim(),
        createdAt: activeKit?.id === kitId ? activeKit.createdAt : nowIso,
        updatedAt: nowIso,
        depth,
        style,
        mode,
        customRefinement: customRefinement.trim(),
        sourceText: sourceText.trim(),
        sourceWordCount: metrics.wordCount,
        sourceEstimatedTokens: metrics.estimatedTokens,
        isInsufficientInput: Boolean(data.isInsufficientInput),
        insufficiencyReason: data.insufficiencyReason,
        topicImages: data.topicImages ?? [],
        mindMap: data.mindMap,
        structuredNotes: data.structuredNotes,
        smartSummary: data.smartSummary,
        revisionSheet: data.revisionSheet,
        flashcards: flashcardsWithIds,
        flashcardStatuses: {},
      };

      setHistory((prev) => {
        const filtered = prev.filter((item) => item.id !== kitId);
        return [newKit, ...filtered];
      });
      setActiveKitId(kitId);
      setActiveTab('notes');

      window.setTimeout(() => {
        outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch {
      setValidationError(
        'Could not reach the NoteCraft AI backend. Please verify the server is running and try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSetCardStatus = (cardId: string, status: FlashcardStatus) => {
    if (!activeKitId) return;
    setHistory((prev) =>
      prev.map((kit) => {
        if (kit.id !== activeKitId) return kit;
        const current = kit.flashcardStatuses[cardId];
        const nextStatuses = { ...kit.flashcardStatuses };
        if (current === status) {
          delete nextStatuses[cardId];
        } else {
          nextStatuses[cardId] = status;
        }
        return {
          ...kit,
          flashcardStatuses: nextStatuses,
        };
      })
    );
  };

  const handleHeaderSelect = (target: 'studio' | OutputTab) => {
    if (target === 'studio') {
      titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (activeKit) {
      setActiveTab(target);
      outputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-gradient-to-b from-slate-50 via-indigo-50/25 to-teal-50/25 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950 text-slate-900 dark:text-slate-100"
    >
      <Header
        hasActiveKit={Boolean(activeKit && !activeKit.isInsufficientInput)}
        activeTab={activeTab}
        onSelectSection={handleHeaderSelect}
        onNewStudyKit={handleNewStudyKit}
      />

      <div className="flex-1 max-w-[1440px] w-full mx-auto flex">
        <HistorySidebar
          history={history}
          activeKitId={activeKitId}
          isOpenMobile={isMobileHistoryOpen}
          onCloseMobile={() => setIsMobileHistoryOpen(false)}
          onSelectKit={handleSelectKit}
          onDeleteKit={handleDeleteKit}
        />

        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Workspace utility toolbar (History toggle on mobile + Light/Dark switch) */}
          <div className="no-print flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setIsMobileHistoryOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <History className="w-3.5 h-3.5" />
                Saved Kits ({history.length})
              </button>
              <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
                100% source-grounded synthesis · Saved locally in your browser
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Light mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Dark mode</span>
                </>
              )}
            </button>
          </div>

          {/* Primary Input Studio */}
          <div ref={titleInputRef} className="scroll-mt-20">
            <InputStudio
              title={title}
              sourceText={sourceText}
              depth={depth}
              style={style}
              customRefinement={customRefinement}
              isGenerating={isGenerating}
              hasActiveKit={Boolean(activeKit)}
              validationError={validationError}
              canOfferTopicMode={canOfferTopicMode}
              onChangeTitle={(val) => {
                setTitle(val);
                if (validationError) {
                  setValidationError(null);
                  setCanOfferTopicMode(false);
                }
              }}
              onChangeSourceText={(val) => {
                setSourceText(val);
                if (validationError) {
                  setValidationError(null);
                  setCanOfferTopicMode(false);
                }
              }}
              onChangeDepth={setDepth}
              onChangeStyle={setStyle}
              onChangeCustomRefinement={setCustomRefinement}
              onLoadSample={handleLoadSample}
              onClearAll={handleClearAll}
              onGenerate={() => handleGenerate()}
              onGenerateFromTopic={() => handleGenerate('topic-only')}
            />
          </div>

          {/* Output Workspace / Loading State */}
          <div ref={outputRef} className="scroll-mt-20">
            {isGenerating ? (
              <LoadingWorkspace />
            ) : (
              <OutputWorkspace
                kit={activeKit}
                activeTab={activeTab}
                onChangeTab={setActiveTab}
                onSetCardStatus={handleSetCardStatus}
                onLoadQuickSample={() => handleLoadSample(SAMPLE_DATASETS[0])}
                onLoadSample={handleLoadSample}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
