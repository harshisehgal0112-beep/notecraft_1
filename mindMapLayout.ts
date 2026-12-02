import type { MindMapBranch, MindMapData } from '../types/study';

export interface MindMapColorTheme {
  name: string;
  stroke: string;
  badgeBg: string;
  badgeText: string;
  cardBgLight: string;
  cardBgDark: string;
  cardBorderLight: string;
  cardBorderDark: string;
  leafBgLight: string;
  leafBgDark: string;
  dotColor: string;
}

export const MIND_MAP_PALETTES: MindMapColorTheme[] = [
  {
    name: 'indigo',
    stroke: '#6366F1',
    badgeBg: '#E0E7FF',
    badgeText: '#3730A3',
    cardBgLight: '#EEF2FF',
    cardBgDark: '#1E1B4B',
    cardBorderLight: '#A5B4FC',
    cardBorderDark: '#4338CA',
    leafBgLight: '#FFFFFF',
    leafBgDark: '#0F172A',
    dotColor: '#6366F1',
  },
  {
    name: 'teal',
    stroke: '#14B8A6',
    badgeBg: '#CCFBF1',
    badgeText: '#115E59',
    cardBgLight: '#F0FDFA',
    cardBgDark: '#042F2E',
    cardBorderLight: '#5EEAD4',
    cardBorderDark: '#0F766E',
    leafBgLight: '#FFFFFF',
    leafBgDark: '#0F172A',
    dotColor: '#14B8A6',
  },
  {
    name: 'violet',
    stroke: '#8B5CF6',
    badgeBg: '#EDE9FE',
    badgeText: '#5B21B6',
    cardBgLight: '#F5F3FF',
    cardBgDark: '#2E1065',
    cardBorderLight: '#C4B5FD',
    cardBorderDark: '#6D28D9',
    leafBgLight: '#FFFFFF',
    leafBgDark: '#0F172A',
    dotColor: '#8B5CF6',
  },
  {
    name: 'amber',
    stroke: '#F59E0B',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
    cardBgLight: '#FFFBEB',
    cardBgDark: '#451A03',
    cardBorderLight: '#FCD34D',
    cardBorderDark: '#B45309',
    leafBgLight: '#FFFFFF',
    leafBgDark: '#0F172A',
    dotColor: '#F59E0B',
  },
  {
    name: 'rose',
    stroke: '#F43F5E',
    badgeBg: '#FFE4E6',
    badgeText: '#9F1239',
    cardBgLight: '#FFF1F2',
    cardBgDark: '#4C0519',
    cardBorderLight: '#FDA4AF',
    cardBorderDark: '#BE123C',
    leafBgLight: '#FFFFFF',
    leafBgDark: '#0F172A',
    dotColor: '#F43F5E',
  },
  {
    name: 'sky',
    stroke: '#0EA5E9',
    badgeBg: '#E0F2FE',
    badgeText: '#075985',
    cardBgLight: '#F0F9FF',
    cardBgDark: '#082F49',
    cardBorderLight: '#7DD3FC',
    cardBorderDark: '#0369A1',
    leafBgLight: '#FFFFFF',
    leafBgDark: '#0F172A',
    dotColor: '#0EA5E9',
  },
];

export interface PositionedLeaf {
  id: string;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pathToParent: string;
}

export interface PositionedBranch {
  branch: MindMapBranch;
  index: number;
  side: 'left' | 'right';
  theme: MindMapColorTheme;
  x: number;
  y: number;
  w: number;
  h: number;
  isCollapsed: boolean;
  pathToCenter: string;
  leaves: PositionedLeaf[];
}

export interface ComputedMindMapLayout {
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  centerW: number;
  centerH: number;
  branches: PositionedBranch[];
}

function buildCubicBezierPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = Math.abs(x2 - x1) * 0.52;
  const c1x = x1 < x2 ? x1 + dx : x1 - dx;
  const c2x = x1 < x2 ? x2 - dx : x2 + dx;
  return `M ${x1} ${y1} C ${c1x} ${y1}, ${c2x} ${y2}, ${x2} ${y2}`;
}

export function computeMindMapLayout(
  mindMap: MindMapData,
  collapsedBranchIds: Record<string, boolean> = {}
): ComputedMindMapLayout {
  const sideMargin = 24;
  const centerW = 204;
  const centerH = 108;
  const centerGap = 44;
  const branchW = 180;
  const branchH = 68;
  const leafGapX = 36;
  const leafW = 176;
  const leafH = 44;
  const width = centerW + 2 * (centerGap + branchW + leafGapX + leafW + sideMargin);
  const centerX = width / 2;
  const leafGap = 10;
  const branchGroupGap = 28;
  const topBottomPadding = 40;

  const branches = mindMap.branches ?? [];
  const rightBranches: Array<{ branch: MindMapBranch; index: number }> = [];
  const leftBranches: Array<{ branch: MindMapBranch; index: number }> = [];

  branches.forEach((branch, index) => {
    if (index % 2 === 0) {
      rightBranches.push({ branch, index });
    } else {
      leftBranches.push({ branch, index });
    }
  });

  const measureGroupHeight = (branch: MindMapBranch): number => {
    const isCollapsed = Boolean(collapsedBranchIds[branch.id]);
    if (isCollapsed || branch.children.length === 0) {
      return branchH;
    }
    const leavesTotal =
      branch.children.length * leafH + (branch.children.length - 1) * leafGap;
    return Math.max(branchH, leavesTotal);
  };

  const sumSideHeight = (items: Array<{ branch: MindMapBranch; index: number }>): number => {
    if (items.length === 0) return 0;
    const groups = items.reduce((acc, item) => acc + measureGroupHeight(item.branch), 0);
    return groups + (items.length - 1) * branchGroupGap;
  };

  const rightTotalH = sumSideHeight(rightBranches);
  const leftTotalH = sumSideHeight(leftBranches);
  const height = Math.max(520, Math.max(rightTotalH, leftTotalH) + topBottomPadding * 2);
  const centerY = height / 2;

  const layoutSide = (
    items: Array<{ branch: MindMapBranch; index: number }>,
    side: 'left' | 'right',
    totalSideH: number
  ): PositionedBranch[] => {
    let cursorY = (height - totalSideH) / 2;
    const positioned: PositionedBranch[] = [];

    for (const { branch, index } of items) {
      const theme = MIND_MAP_PALETTES[index % MIND_MAP_PALETTES.length];
      const isCollapsed = Boolean(collapsedBranchIds[branch.id]);
      const groupH = measureGroupHeight(branch);
      const branchCenterY = cursorY + groupH / 2;
      const branchY = branchCenterY - branchH / 2;

      const branchX =
        side === 'right'
          ? centerX + centerW / 2 + centerGap
          : centerX - centerW / 2 - centerGap - branchW;

      const centerAnchorX = side === 'right' ? centerX + centerW / 2 : centerX - centerW / 2;
      const branchInnerAnchorX = side === 'right' ? branchX : branchX + branchW;
      const pathToCenter = buildCubicBezierPath(
        centerAnchorX,
        centerY,
        branchInnerAnchorX,
        branchCenterY
      );

      const leaves: PositionedLeaf[] = [];
      if (!isCollapsed && branch.children.length > 0) {
        const leavesTotalH =
          branch.children.length * leafH + (branch.children.length - 1) * leafGap;
        let leafY = branchCenterY - leavesTotalH / 2;
        const branchOuterAnchorX = side === 'right' ? branchX + branchW : branchX;
        const leafX =
          side === 'right' ? branchX + branchW + leafGapX : branchX - leafGapX - leafW;
        const leafInnerAnchorX = side === 'right' ? leafX : leafX + leafW;

        branch.children.forEach((childText, cIdx) => {
          const leafCenterY = leafY + leafH / 2;
          leaves.push({
            id: `${branch.id}-leaf-${cIdx}`,
            text: childText,
            x: leafX,
            y: leafY,
            w: leafW,
            h: leafH,
            pathToParent: buildCubicBezierPath(
              branchOuterAnchorX,
              branchCenterY,
              leafInnerAnchorX,
              leafCenterY
            ),
          });
          leafY += leafH + leafGap;
        });
      }

      positioned.push({
        branch,
        index,
        side,
        theme,
        x: branchX,
        y: branchY,
        w: branchW,
        h: branchH,
        isCollapsed,
        pathToCenter,
        leaves,
      });

      cursorY += groupH + branchGroupGap;
    }

    return positioned;
  };

  return {
    width,
    height,
    centerX,
    centerY,
    centerW,
    centerH,
    branches: [
      ...layoutSide(rightBranches, 'right', rightTotalH),
      ...layoutSide(leftBranches, 'left', leftTotalH),
    ],
  };
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapSvgLines(text: string, maxChars: number, maxLines: number): string[] {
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

export function buildMindMapSvgString(
  mindMap: MindMapData,
  collapsedBranchIds: Record<string, boolean> = {},
  isDark = false
): string {
  const layout = computeMindMapLayout(mindMap, collapsedBranchIds);
  const bg = isDark ? '#020617' : '#F8FAFC';
  const centerFill = isDark ? '#1E1B4B' : '#FFFFFF';
  const centerText = isDark ? '#F8FAFC' : '#0F172A';
  const subtitleText = isDark ? '#CBD5E1' : '#475569';

  const paths: string[] = [];
  const nodes: string[] = [];

  for (const item of layout.branches) {
    paths.push(
      `<path d="${item.pathToCenter}" fill="none" stroke="${item.theme.stroke}" stroke-width="3" stroke-linecap="round" opacity="0.82" />`
    );
    for (const leaf of item.leaves) {
      paths.push(
        `<path d="${leaf.pathToParent}" fill="none" stroke="${item.theme.stroke}" stroke-width="2" stroke-linecap="round" opacity="0.6" />`
      );
      const leafBg = isDark ? item.theme.leafBgDark : item.theme.leafBgLight;
      const leafBorder = isDark ? item.theme.cardBorderDark : item.theme.cardBorderLight;
      const leafLines = wrapSvgLines(leaf.text, 22, 2);
      const leafTextY = leafLines.length > 1 ? leaf.y + 18 : leaf.y + 26;
      const leafTspans = leafLines
        .map(
          (line, lIdx) =>
            `<tspan x="${leaf.x + 22}" dy="${lIdx === 0 ? 0 : 14}">${escapeXml(line)}</tspan>`
        )
        .join('');

      nodes.push(`
        <g>
          <rect x="${leaf.x}" y="${leaf.y}" width="${leaf.w}" height="${leaf.h}" rx="11" fill="${leafBg}" stroke="${leafBorder}" stroke-width="1.5" />
          <circle cx="${leaf.x + 12}" cy="${leaf.y + leaf.h / 2}" r="3.5" fill="${item.theme.dotColor}" />
          <text y="${leafTextY}" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="500" fill="${centerText}">${leafTspans}</text>
        </g>
      `);
    }

    const branchBg = isDark ? item.theme.cardBgDark : item.theme.cardBgLight;
    const branchBorder = isDark ? item.theme.cardBorderDark : item.theme.cardBorderLight;
    const branchLines = wrapSvgLines(item.branch.label, 19, 2);
    const branchTextY = branchLines.length > 1 ? item.y + 28 : item.y + 39;
    const branchTspans = branchLines
      .map(
        (line, lIdx) =>
          `<tspan x="${item.x + item.w / 2}" dy="${lIdx === 0 ? 0 : 17}">${escapeXml(line)}</tspan>`
      )
      .join('');

    nodes.push(`
      <g>
        <rect x="${item.x}" y="${item.y}" width="${item.w}" height="${item.h}" rx="15" fill="${branchBg}" stroke="${branchBorder}" stroke-width="2" />
        <text y="${branchTextY}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="${centerText}">${branchTspans}</text>
      </g>
    `);
  }

  const centerLines = wrapSvgLines(mindMap.centralTopic, 19, 2);
  const centerYStart = centerLines.length > 1 ? layout.centerY - 12 : layout.centerY - 2;
  const centerTspans = centerLines
    .map(
      (line, i) =>
        `<tspan x="${layout.centerX}" dy="${i === 0 ? 0 : 20}">${escapeXml(line)}</tspan>`
    )
    .join('');
  const subLine = wrapSvgLines(mindMap.centralSubtitle || 'Study Mind Map', 26, 1)[0] || '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}" height="${layout.height}">
  <defs>
    <linearGradient id="hubGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4F46E5" />
      <stop offset="100%" stop-color="#0D9488" />
    </linearGradient>
  </defs>
  <rect width="${layout.width}" height="${layout.height}" fill="${bg}" />
  ${paths.join('\n  ')}
  ${nodes.join('\n  ')}
  <g>
    <rect x="${layout.centerX - layout.centerW / 2}" y="${layout.centerY - layout.centerH / 2}" width="${layout.centerW}" height="${layout.centerH}" rx="22" fill="${centerFill}" stroke="url(#hubGrad)" stroke-width="3" />
    <text y="${centerYStart}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="800" fill="${centerText}">${centerTspans}</text>
    <text x="${layout.centerX}" y="${layout.centerY + 34}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="500" fill="${subtitleText}">${escapeXml(subLine)}</text>
  </g>
</svg>`;
}
