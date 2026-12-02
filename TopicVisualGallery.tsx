import { useEffect, useState } from 'react';
import { Image as ImageIcon, Sparkles, X, ZoomIn } from 'lucide-react';
import type { TopicImage } from '../types/study';
import { buildConceptDiagramSvgDataUrl } from '../utils/topicVisuals';

interface TopicVisualGalleryProps {
  topicTitle?: string;
  images: TopicImage[];
}

export function TopicVisualGallery({ topicTitle, images }: TopicVisualGalleryProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [fallbackUrls, setFallbackUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    setSelectedIdx(null);
    setFallbackUrls({});
  }, [topicTitle, images]);

  useEffect(() => {
    if (selectedIdx === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIdx(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIdx]);

  if (!images || images.length === 0) {
    return null;
  }

  const handleImageError = (img: TopicImage, index: number) => {
    setFallbackUrls((prev) => {
      if (prev[img.id]) return prev;
      return {
        ...prev,
        [img.id]: buildConceptDiagramSvgDataUrl({
          title: img.title || topicTitle || 'Study Visual',
          subtitle: img.caption,
          keyLabels: img.keyLabels,
          variantIndex: index,
        }),
      };
    });
  };

  const activeImage = selectedIdx !== null ? images[selectedIdx] ?? null : null;
  const activeUrl = activeImage
    ? fallbackUrls[activeImage.id] ?? activeImage.imageUrl
    : '';
  const activeIsDiagram = activeImage
    ? Boolean(fallbackUrls[activeImage.id]) || activeImage.kind === 'diagram'
    : false;

  return (
    <div className="space-y-3" data-testid="topic-visual-gallery">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300">
            <ImageIcon className="w-4 h-4 shrink-0" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Topic Visuals &amp; Concept Diagrams
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visual aids matched to your study topic — click any card to inspect
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/70 px-2.5 py-1 rounded-md">
          <Sparkles className="w-3 h-3" />
          {images.length} visual{images.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {images.map((img, idx) => {
          const resolvedUrl = fallbackUrls[img.id] ?? img.imageUrl;
          const isDiagram = Boolean(fallbackUrls[img.id]) || img.kind === 'diagram';

          return (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-label={`Inspect visual: ${img.title}`}
              className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 overflow-hidden shadow-xs hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md transition-all cursor-pointer flex flex-col"
            >
              <div
                className={`relative aspect-[16/10] w-full overflow-hidden border-b border-slate-100 dark:border-slate-800 ${
                  isDiagram
                    ? 'bg-white p-2'
                    : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                <img
                  src={resolvedUrl}
                  alt={img.title}
                  referrerPolicy="no-referrer"
                  onError={() => handleImageError(img, idx)}
                  className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
                    isDiagram ? 'object-contain' : 'object-cover'
                  }`}
                />
                <span className="no-print absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold bg-slate-900/80 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                  <ZoomIn className="w-3 h-3" />
                  Inspect
                </span>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <span
                    className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md mb-1.5 ${
                      isDiagram
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300'
                    }`}
                  >
                    {isDiagram ? 'Concept Diagram' : 'Topic Visual'}
                  </span>
                  <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white leading-snug group-hover:text-indigo-700 dark:group-hover:text-indigo-300 transition-colors">
                    {img.title}
                  </h4>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                    {img.caption}
                  </p>
                </div>

                {img.keyLabels && img.keyLabels.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {img.keyLabels.slice(0, 3).map((label, lIdx) => (
                      <span
                        key={lIdx}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Lightbox Modal */}
      {activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="visual-lightbox-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs"
          onClick={() => setSelectedIdx(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-4">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {activeImage.sourceLabel}
                </span>
                <h4
                  id="visual-lightbox-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  {activeImage.title}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Close visual preview"
                onClick={() => setSelectedIdx(null)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div
                className={`rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center justify-center ${
                  activeIsDiagram
                    ? 'bg-white p-3'
                    : 'bg-slate-100 dark:bg-slate-950'
                }`}
              >
                <img
                  src={activeUrl}
                  alt={activeImage.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[55vh] w-full object-contain"
                />
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {activeImage.caption}
              </p>

              {activeImage.keyLabels && activeImage.keyLabels.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Key visual concepts:
                  </span>
                  {activeImage.keyLabels.map((label, lIdx) => (
                    <span
                      key={lIdx}
                      className="text-xs font-medium px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/70 text-indigo-700 dark:text-indigo-300"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
