export interface ConceptDiagramOptions {
  title: string;
  subtitle?: string;
  keyLabels?: string[];
  variantIndex?: number;
}

const PALETTES = [
  {
    bgStart: '#EEF2FF',
    bgEnd: '#CCFBF1',
    accent: '#4F46E5',
    accentSecondary: '#0D9488',
    pillBg: '#E0E7FF',
    pillText: '#312E81',
    nodeStroke: '#818CF8',
  },
  {
    bgStart: '#ECFDF5',
    bgEnd: '#E0F2FE',
    accent: '#059669',
    accentSecondary: '#0284C7',
    pillBg: '#D1FAE5',
    pillText: '#064E3B',
    nodeStroke: '#34D399',
  },
  {
    bgStart: '#FFFBEB',
    bgEnd: '#FCE7F3',
    accent: '#D97706',
    accentSecondary: '#DB2777',
    pillBg: '#FEF3C7',
    pillText: '#78350F',
    nodeStroke: '#FBBF24',
  },
];

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length === maxLines) {
          lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(3, maxChars - 1))}…`;
          return lines;
        }
      }
      current = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

/**
 * Generates a crisp, self-contained educational SVG concept diagram data URL.
 * Used both as a fallback when an external encyclopedia thumbnail is unavailable
 * and in the 100% offline standalone edition.
 */
export function buildConceptDiagramSvgDataUrl(options: ConceptDiagramOptions): string {
  const idx = Math.abs(options.variantIndex ?? 0) % PALETTES.length;
  const palette = PALETTES[idx];

  const cleanTitle = options.title.trim() || 'Study Concept Map';
  const titleLines = wrapLines(cleanTitle, 32, 2);
  const subtitleLines = wrapLines(
    options.subtitle?.trim() || 'Visual overview of key relationships and definitions',
    54,
    2
  );

  const rawLabels = (options.keyLabels ?? [])
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 4);

  const labels =
    rawLabels.length > 0
      ? rawLabels
      : ['Core Concept', 'Key Mechanism', 'Important Terms', 'Exam Focus'];

  const nodePositions = [
    { x: 56, y: 232, w: 324, h: 86 },
    { x: 420, y: 232, w: 324, h: 86 },
    { x: 56, y: 344, w: 324, h: 86 },
    { x: 420, y: 344, w: 324, h: 86 },
  ];

  const connectorsSvg = labels
    .map((_, i) => {
      const pos = nodePositions[i];
      const cx = pos.x + pos.w / 2;
      const cy = pos.y;
      return `<path d="M 400 184 C 400 208, ${cx} 204, ${cx} ${cy}" fill="none" stroke="${palette.nodeStroke}" stroke-width="2.5" stroke-dasharray="5 4" opacity="0.85" />`;
    })
    .join('');

  const nodesSvg = labels
    .map((label, i) => {
      const pos = nodePositions[i];
      const wrapped = wrapLines(label, 24, 2);
      const badgeNum = String(i + 1).padStart(2, '0');
      const textStartY = wrapped.length > 1 ? pos.y + 41 : pos.y + 50;
      const tspans = wrapped
        .map(
          (line, lineIdx) =>
            `<tspan x="${pos.x + 62}" dy="${lineIdx === 0 ? 0 : 21}">${escapeXml(line)}</tspan>`
        )
        .join('');

      return `
        <g>
          <rect x="${pos.x}" y="${pos.y}" width="${pos.w}" height="${pos.h}" rx="16" fill="#FFFFFF" fill-opacity="0.96" stroke="${palette.nodeStroke}" stroke-width="1.8" />
          <rect x="${pos.x + 16}" y="${pos.y + 23}" width="34" height="34" rx="10" fill="${palette.pillBg}" />
          <text x="${pos.x + 33}" y="${pos.y + 45}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="${palette.pillText}">${badgeNum}</text>
          <text y="${textStartY}" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#0F172A">${tspans}</text>
        </g>
      `;
    })
    .join('');

  const titleTspans = titleLines
    .map(
      (line, i) =>
        `<tspan x="400" dy="${i === 0 ? 0 : 26}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const subtitleTspans = subtitleLines
    .map(
      (line, i) =>
        `<tspan x="400" dy="${i === 0 ? 0 : 18}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" width="800" height="480" role="img" aria-label="${escapeXml(cleanTitle)}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${palette.bgStart}" />
      <stop offset="100%" stop-color="${palette.bgEnd}" />
    </linearGradient>
    <linearGradient id="headerGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${palette.accent}" />
      <stop offset="100%" stop-color="${palette.accentSecondary}" />
    </linearGradient>
  </defs>
  <rect width="800" height="480" rx="24" fill="url(#bgGrad)" />
  <circle cx="740" cy="54" r="76" fill="${palette.accent}" fill-opacity="0.08" />
  <circle cx="64" cy="430" r="88" fill="${palette.accentSecondary}" fill-opacity="0.09" />
  ${connectorsSvg}
  <rect x="112" y="34" width="576" height="150" rx="22" fill="#FFFFFF" fill-opacity="0.98" stroke="${palette.nodeStroke}" stroke-width="2" />
  <rect x="112" y="34" width="576" height="10" rx="5" fill="url(#headerGrad)" />
  <rect x="316" y="54" width="168" height="24" rx="12" fill="${palette.pillBg}" />
  <text x="400" y="70" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" letter-spacing="0.8" fill="${palette.pillText}">CONCEPT DIAGRAM</text>
  <text y="${titleLines.length > 1 ? 105 : 114}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="800" fill="#0F172A">${titleTspans}</text>
  <text y="${titleLines.length > 1 ? 152 : 144}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="500" fill="#475569">${subtitleTspans}</text>
  ${nodesSvg}
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export interface NotesShapeForFallback {
  sections: Array<{
    heading: string;
    overview: string;
    keyPoints: string[];
  }>;
  keyTakeaways: string[];
}

function stripMarkdownBold(raw: string): string {
  return raw.replace(/\*\*/g, '').trim();
}

export function buildFallbackTopicVisuals(
  topicTitle: string,
  notes: NotesShapeForFallback
): Array<{
  id: string;
  title: string;
  caption: string;
  searchQuery: string;
  imageUrl: string;
  sourceLabel: string;
  kind: 'reference' | 'diagram';
  keyLabels?: string[];
}> {
  const cleanTitle = topicTitle.trim() || 'Study Topic';
  const sections = (notes?.sections ?? []).slice(0, 3);

  if (sections.length === 0) {
    return [
      {
        id: 'fallback-visual-1',
        title: `${cleanTitle} Overview`,
        caption: `Visual concept summary for ${cleanTitle}.`,
        searchQuery: cleanTitle,
        imageUrl: buildConceptDiagramSvgDataUrl({
          title: cleanTitle,
          subtitle: 'Key ideas and study overview',
          keyLabels: (notes?.keyTakeaways ?? []).slice(0, 4).map((t) => stripMarkdownBold(t).slice(0, 28)),
          variantIndex: 0,
        }),
        sourceLabel: 'Concept Diagram',
        kind: 'diagram',
        keyLabels: (notes?.keyTakeaways ?? []).slice(0, 3).map((t) => stripMarkdownBold(t).slice(0, 24)),
      },
    ];
  }

  return sections.map((sec, idx) => {
    const labels = sec.keyPoints
      .slice(0, 4)
      .map((pt) => {
        const cleaned = stripMarkdownBold(pt);
        const beforeColon = cleaned.split(':')[0].trim();
        const candidate = beforeColon.length <= 30 ? beforeColon : cleaned.slice(0, 28);
        return candidate;
      })
      .filter(Boolean);

    return {
      id: `fallback-visual-${idx + 1}`,
      title: sec.heading,
      caption: sec.overview || `Core visual breakdown of ${sec.heading} in ${cleanTitle}.`,
      searchQuery: `${cleanTitle} ${sec.heading}`,
      imageUrl: buildConceptDiagramSvgDataUrl({
        title: sec.heading,
        subtitle: sec.overview || `Key concepts in ${cleanTitle}`,
        keyLabels: labels,
        variantIndex: idx,
      }),
      sourceLabel: 'Concept Diagram',
      kind: 'diagram' as const,
      keyLabels: labels.slice(0, 3),
    };
  });
}

export function deriveMindMapFromNotes(
  topicTitle: string,
  notes: NotesShapeForFallback
): {
  centralTopic: string;
  centralSubtitle: string;
  branches: Array<{
    id: string;
    label: string;
    summary: string;
    children: string[];
  }>;
} {
  const cleanTitle = topicTitle.trim() || 'Study Topic';
  const sections = (notes?.sections ?? []).slice(0, 6);

  const branches = sections.map((sec, idx) => {
    const children = sec.keyPoints
      .slice(0, 4)
      .map((pt) => {
        const cleaned = stripMarkdownBold(pt);
        const colonIdx = cleaned.indexOf(':');
        if (colonIdx > 2 && colonIdx < 36) {
          return cleaned.slice(0, Math.min(cleaned.length, 54));
        }
        return cleaned.length > 52 ? `${cleaned.slice(0, 49)}…` : cleaned;
      })
      .filter(Boolean);

    return {
      id: `branch-${idx + 1}`,
      label: sec.heading,
      summary: sec.overview || `Core ideas under ${sec.heading}.`,
      children: children.length > 0 ? children : [sec.overview || sec.heading],
    };
  });

  if (branches.length === 0 && (notes?.keyTakeaways?.length ?? 0) > 0) {
    branches.push({
      id: 'branch-1',
      label: 'Key Takeaways',
      summary: `Essential conclusions for ${cleanTitle}.`,
      children: notes.keyTakeaways.slice(0, 4).map((t) => stripMarkdownBold(t).slice(0, 50)),
    });
  }

  return {
    centralTopic: cleanTitle,
    centralSubtitle: `${branches.length} core concept branches`,
    branches,
  };
}
