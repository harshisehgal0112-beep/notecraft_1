import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Download,
  ListTree,
  Maximize2,
  Minimize2,
  Network,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { MindMapData } from '../types/study';
import {
  buildMindMapSvgString,
  computeMindMapLayout,
  MIND_MAP_PALETTES,
} from '../utils/mindMapLayout';

interface MindMapViewProps {
  kitId?: string;
  mindMap: MindMapData;
}

const BRANCH_CARD_CLASSES = [
  'bg-indigo-50/90 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-100',
  'bg-teal-50/90 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-950 dark:text-teal-100',
  'bg-violet-50/90 dark:bg-violet-950/60 border-violet-300 dark:border-violet-700 text-violet-950 dark:text-violet-100',
  'bg-amber-50/90 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100',
  'bg-rose-50/90 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-950 dark:text-rose-100',
  'bg-sky-50/90 dark:bg-sky-950/60 border-sky-300 dark:border-sky-700 text-sky-950 dark:text-sky-100',
];

const BADGE_CLASSES = [
  'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-700 dark:text-indigo-300',
  'bg-teal-100 dark:bg-teal-900/80 text-teal-700 dark:text-teal-300',
  'bg-violet-100 dark:bg-violet-900/80 text-violet-700 dark:text-violet-300',
  'bg-amber-100 dark:bg-amber-900/80 text-amber-800 dark:text-amber-300',
  'bg-rose-100 dark:bg-rose-900/80 text-rose-700 dark:text-rose-300',
  'bg-sky-100 dark:bg-sky-900/80 text-sky-700 dark:text-sky-300',
];

export function MindMapView({ kitId, mindMap }: MindMapViewProps) {
  const [viewMode, setViewMode] = useState<'radial' | 'explorer'>('radial');
  const [zoom, setZoom] = useState<number>(1);
  const [hasManualZoom, setHasManualZoom] = useState<boolean>(false);
  const [fitZoom, setFitZoom] = useState<number>(1);
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({});
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(
    mindMap.branches[0]?.id ?? null
  );
  const radialViewportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCollapsedMap({});
    setHasManualZoom(false);
    setSelectedBranchId(mindMap.branches[0]?.id ?? null);
  }, [kitId, mindMap]);

  const layout = useMemo(
    () => computeMindMapLayout(mindMap, collapsedMap),
    [mindMap, collapsedMap]
  );

  useEffect(() => {
    const el = radialViewportRef.current;
    if (!el || viewMode !== 'radial') return;

    const updateFit = () => {
      const available = el.clientWidth - 28;
      if (available <= 0) return;
      const computed =
        available >= 680
          ? Math.max(0.74, Math.min(1, Number((available / layout.width).toFixed(2))))
          : 0.78;
      setFitZoom(computed);
      if (!hasManualZoom) {
        setZoom(computed);
      }
    };

    updateFit();
    const observer = new ResizeObserver(updateFit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [layout.width, viewMode, hasManualZoom]);

  const allCollapsed =
    mindMap.branches.length > 0 &&
    mindMap.branches.every((b) => Boolean(collapsedMap[b.id]));

  const toggleBranchCollapse = (branchId: string) => {
    setCollapsedMap((prev) => ({
      ...prev,
      [branchId]: !prev[branchId],
    }));
    setSelectedBranchId(branchId);
  };

  const handleToggleAll = () => {
    if (allCollapsed) {
      setCollapsedMap({});
    } else {
      const next: Record<string, boolean> = {};
      for (const b of mindMap.branches) {
        next[b.id] = true;
      }
      setCollapsedMap(next);
    }
  };

  const handleDownloadSvg = () => {
    const isDark = document.documentElement.classList.contains('dark');
    const svgString = buildMindMapSvgString(mindMap, collapsedMap, isDark);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const slug =
      mindMap.centralTopic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'study-mind-map';
    const link = document.createElement('a');
    link.href = url;
    link.download = `${slug}-mindmap.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedBranchIndex = mindMap.branches.findIndex(
    (b) => b.id === selectedBranchId
  );
  const activeBranch =
    selectedBranchIndex >= 0
      ? mindMap.branches[selectedBranchIndex]
      : mindMap.branches[0] ?? null;
  const activeColorIdx = selectedBranchIndex >= 0 ? selectedBranchIndex : 0;

  return (
    <div className="space-y-5" data-testid="mindmap-studio">
      {/* Mind Map Header & Interactive Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-indigo-50/70 via-white to-teal-50/70 dark:from-indigo-950/30 dark:via-slate-900 dark:to-teal-950/30 p-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-indigo-500 to-teal-500 text-white shadow-xs shrink-0">
            <Network className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Interactive Concept Mind Map
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Explore {mindMap.branches.length} interconnected branches · Click any node to expand, collapse, or inspect details
            </p>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div
            role="group"
            aria-label="Mind map layout mode"
            className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'radial'}
              onClick={() => setViewMode('radial')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                viewMode === 'radial'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Network className="w-3.5 h-3.5" />
              Radial Web
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'explorer'}
              onClick={() => setViewMode('explorer')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                viewMode === 'explorer'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ListTree className="w-3.5 h-3.5" />
              Branch Explorer
            </button>
          </div>

          {viewMode === 'radial' && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 py-1">
              <button
                type="button"
                aria-label="Zoom out mind map"
                onClick={() => {
                  setHasManualZoom(true);
                  setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))));
                }}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-xs font-semibold tabular-nums px-1.5 text-slate-700 dark:text-slate-200">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Zoom in mind map"
                onClick={() => {
                  setHasManualZoom(true);
                  setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))));
                }}
                className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              {hasManualZoom && (
                <button
                  type="button"
                  aria-label="Reset mind map zoom"
                  onClick={() => {
                    setHasManualZoom(false);
                    setZoom(fitZoom);
                  }}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleAll}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {allCollapsed ? (
              <>
                <Maximize2 className="w-3.5 h-3.5 text-indigo-500" />
                Expand All
              </>
            ) : (
              <>
                <Minimize2 className="w-3.5 h-3.5 text-indigo-500" />
                Collapse All
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadSvg}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gradient-to-r from-indigo-600 to-teal-600 text-white hover:from-indigo-500 hover:to-teal-500 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export .svg
          </button>
        </div>
      </div>

      {/* Radial Web Canvas */}
      {viewMode === 'radial' ? (
        <div
          ref={radialViewportRef}
          data-testid="mindmap-radial-canvas"
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/80 overflow-auto p-3 sm:p-4"
        >
          <div
            className="mx-auto relative select-none transition-all duration-200"
            style={{
              width: `${layout.width * zoom}px`,
              height: `${layout.height * zoom}px`,
            }}
          >
            <div
              className="relative origin-top-left"
              style={{
                width: `${layout.width}px`,
                height: `${layout.height}px`,
                transform: `scale(${zoom})`,
              }}
            >
              {/* Curved SVG Connectors */}
              <svg
                width={layout.width}
                height={layout.height}
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                className="absolute inset-0 pointer-events-none"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="mindmapAmbient" cx="50%" cy="50%" r="55%">
                    <stop offset="0%" stopColor="#6366F1" stopOpacity="0.11" />
                    <stop offset="55%" stopColor="#14B8A6" stopOpacity="0.05" />
                    <stop offset="100%" stopColor="#000000" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <rect width={layout.width} height={layout.height} fill="url(#mindmapAmbient)" />
                {layout.branches.map((item) => (
                  <g key={item.branch.id}>
                    <path
                      d={item.pathToCenter}
                      fill="none"
                      stroke={item.theme.stroke}
                      strokeWidth={selectedBranchId === item.branch.id ? 3.5 : 2.5}
                      strokeLinecap="round"
                      opacity={selectedBranchId === item.branch.id ? 0.95 : 0.68}
                    />
                    {item.leaves.map((leaf) => (
                      <path
                        key={leaf.id}
                        d={leaf.pathToParent}
                        fill="none"
                        stroke={item.theme.stroke}
                        strokeWidth={1.8}
                        strokeLinecap="round"
                        opacity={0.58}
                      />
                    ))}
                  </g>
                ))}
              </svg>

              {/* Central Topic Hub */}
              <div
                style={{
                  left: `${layout.centerX - layout.centerW / 2}px`,
                  top: `${layout.centerY - layout.centerH / 2}px`,
                  width: `${layout.centerW}px`,
                  height: `${layout.centerH}px`,
                }}
                className="absolute rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-teal-600 p-[2px] shadow-lg"
              >
                <div className="w-full h-full rounded-[14px] bg-white dark:bg-slate-900 px-4 py-3 flex flex-col items-center justify-center text-center">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mb-1">
                    <Sparkles className="w-3 h-3" />
                    Central Topic
                  </span>
                  <h4 className="font-display text-sm font-extrabold text-slate-900 dark:text-white leading-tight line-clamp-2">
                    {mindMap.centralTopic}
                  </h4>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                    {mindMap.centralSubtitle}
                  </p>
                </div>
              </div>

              {/* Branch & Child Leaf Nodes */}
              {layout.branches.map((item) => {
                const colorClass =
                  BRANCH_CARD_CLASSES[item.index % BRANCH_CARD_CLASSES.length];
                const badgeClass = BADGE_CLASSES[item.index % BADGE_CLASSES.length];
                const isSelected = selectedBranchId === item.branch.id;
                const theme = MIND_MAP_PALETTES[item.index % MIND_MAP_PALETTES.length];

                return (
                  <div key={item.branch.id}>
                    <button
                      type="button"
                      aria-expanded={!item.isCollapsed}
                      onClick={() => toggleBranchCollapse(item.branch.id)}
                      style={{
                        left: `${item.x}px`,
                        top: `${item.y}px`,
                        width: `${item.w}px`,
                        height: `${item.h}px`,
                      }}
                      className={`absolute rounded-xl border-2 px-3 py-2 text-left transition-all cursor-pointer shadow-xs hover:shadow-md flex items-center justify-between gap-2 ${colorClass} ${
                        isSelected
                          ? 'ring-2 ring-indigo-500/60 dark:ring-indigo-400/60 scale-[1.02]'
                          : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <span
                          className={`inline-block font-mono text-[10px] font-bold px-1.5 py-0.5 rounded mb-0.5 ${badgeClass}`}
                        >
                          {String(item.index + 1).padStart(2, '0')} · {item.branch.children.length} nodes
                        </span>
                        <div className="font-display text-xs font-bold leading-snug line-clamp-2">
                          {item.branch.label}
                        </div>
                      </div>
                      <span className="shrink-0 opacity-75">
                        {item.isCollapsed ? (
                          <ChevronRight className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {item.leaves.map((leaf) => (
                      <button
                        key={leaf.id}
                        type="button"
                        onClick={() => setSelectedBranchId(item.branch.id)}
                        style={{
                          left: `${leaf.x}px`,
                          top: `${leaf.y}px`,
                          width: `${leaf.w}px`,
                          height: `${leaf.h}px`,
                        }}
                        className="absolute rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-left shadow-xs hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer flex items-center gap-2"
                      >
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: theme.dotColor }}
                        />
                        <span className="text-[11px] font-medium text-slate-800 dark:text-slate-200 leading-tight line-clamp-2">
                          {leaf.text}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Structured Branch Explorer View */
        <div data-testid="mindmap-tree-view" className="space-y-4">
          <div className="rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-teal-600 p-4 text-white shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-90">
              Central Topic
            </div>
            <h4 className="font-display text-lg font-extrabold mt-0.5">
              {mindMap.centralTopic}
            </h4>
            <p className="text-xs opacity-90 mt-0.5">{mindMap.centralSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mindMap.branches.map((branch, idx) => {
              const colorClass = BRANCH_CARD_CLASSES[idx % BRANCH_CARD_CLASSES.length];
              const badgeClass = BADGE_CLASSES[idx % BADGE_CLASSES.length];
              const isCollapsed = Boolean(collapsedMap[branch.id]);
              return (
                <div
                  key={branch.id}
                  className={`rounded-xl border p-4 transition-all ${colorClass}`}
                >
                  <button
                    type="button"
                    aria-expanded={!isCollapsed}
                    onClick={() => toggleBranchCollapse(branch.id)}
                    className="w-full text-left flex items-start justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <span
                        className={`inline-block font-mono text-[10px] font-bold px-2 py-0.5 rounded mb-1 ${badgeClass}`}
                      >
                        Branch {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h5 className="font-display text-sm font-bold leading-snug">
                        {branch.label}
                      </h5>
                    </div>
                    <span className="mt-1 opacity-75 shrink-0">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {!isCollapsed && (
                    <div className="mt-2.5 space-y-2.5">
                      <p className="text-xs opacity-90 leading-relaxed">
                        {branch.summary}
                      </p>
                      <ul className="space-y-1.5">
                        {branch.children.map((child, cIdx) => (
                          <li
                            key={cIdx}
                            className="text-xs font-medium px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/80 border border-white/80 dark:border-slate-800 text-slate-800 dark:text-slate-200"
                          >
                            {child}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Focused Branch Detail Inspector */}
      {activeBranch && (
        <div
          className={`rounded-xl border p-4 transition-colors ${
            BRANCH_CARD_CLASSES[activeColorIdx % BRANCH_CARD_CLASSES.length]
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <span
                className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                  BADGE_CLASSES[activeColorIdx % BADGE_CLASSES.length]
                }`}
              >
                Focused Branch {String(activeColorIdx + 1).padStart(2, '0')}
              </span>
              <h4 className="font-display text-sm sm:text-base font-bold">
                {activeBranch.label}
              </h4>
            </div>
            <span className="text-xs opacity-80">
              {activeBranch.children.length} connected concepts
            </span>
          </div>
          <p className="text-xs sm:text-sm opacity-90 leading-relaxed mb-3">
            {activeBranch.summary}
          </p>
          <div className="flex flex-wrap gap-2">
            {activeBranch.children.map((child, cIdx) => (
              <span
                key={cIdx}
                className="text-xs font-medium px-2.5 py-1 rounded-lg bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-200"
              >
                {child}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
