import type { TopicImage } from '../src/types/study.ts';
import { buildConceptDiagramSvgDataUrl } from '../src/utils/topicVisuals.ts';

export interface VisualSuggestionInput {
  title: string;
  caption: string;
  searchQuery: string;
  keyLabels?: string[];
}

interface WikiCandidate {
  imageUrl: string;
  pageTitle: string;
  sourceLabel: string;
  kind: 'reference' | 'diagram';
  score: number;
}

const WIKI_HEADERS = {
  'User-Agent': 'NoteCraftAI/1.0 (educational-study-workspace; contact@notecraft.local)',
  Accept: 'application/json',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'from', 'into', 'about', 'that', 'this', 'what',
  'how', 'why', 'chapter', 'unit', 'part', 'module', 'section', 'lecture',
  'notes', 'overview', 'introduction', 'causes', 'impact', 'study', 'guide',
  'basics', 'fundamentals', 'process', 'system', 'systems', 'theory', 'model',
]);

const BLOCKED_IMAGE_PATTERNS = [
  /commons-logo/i,
  /wikipedia-logo/i,
  /wikibooks/i,
  /wikiversity/i,
  /ambox/i,
  /question_book/i,
  /disambig/i,
  /padlock/i,
  /flag_of_/i,
  /crystal_clear/i,
  /nuvola_/i,
  /symbol_/i,
  /edit-clear/i,
  /text_document/i,
  /\.(tif|tiff|pdf|djvu|webm|ogv|ogg|mp3|wav)(\?|$)/i,
];

const DIAGRAM_NAME_PATTERNS = [
  /\.svg(\.png)?(\?|$)/i,
  /diagram/i,
  /cycle/i,
  /pathway/i,
  /structure/i,
  /scheme/i,
  /network/i,
  /mechanism/i,
  /anatomy/i,
  /chart/i,
];

const queryCache = new Map<string, Array<Omit<WikiCandidate, 'score'>>>();
const MAX_CACHE_ENTRIES = 200;

export function cleanTopicTitle(rawTitle: string): string {
  return rawTitle
    .replace(/\b(chapter|unit|lesson|module|part|lecture)\s*[-:#]?\s*[a-z0-9ivx]+\b/gi, ' ')
    .replace(/^(introduction to|overview of|causes and impact of|basics of|fundamentals of)\s+/i, ' ')
    .replace(/[-–—:|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractTopicKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
}

export function scoreWikiCandidateRelevance(
  pageTitle: string,
  imageUrl: string,
  queryKeywords: string[],
  topicKeywords: string[]
): number {
  const haystack = `${pageTitle} ${decodeURIComponent(imageUrl)}`.toLowerCase();
  let score = 0;

  for (const kw of queryKeywords) {
    if (haystack.includes(kw)) {
      score += 3;
    }
  }
  for (const kw of topicKeywords) {
    if (haystack.includes(kw)) {
      score += 2;
    }
  }

  // Slight bonus for non-portrait diagrams/illustrations
  if (classifyVisualKind(imageUrl) === 'diagram') {
    score += 1;
  }

  return score;
}

export function isAcceptableWikiThumbnail(
  url: string,
  width?: number,
  height?: number
): boolean {
  if (!url || !url.startsWith('https://')) {
    return false;
  }
  if (BLOCKED_IMAGE_PATTERNS.some((pattern) => pattern.test(url))) {
    return false;
  }
  if (typeof width === 'number' && width < 220) {
    return false;
  }
  if (typeof height === 'number' && height < 150) {
    return false;
  }
  if (
    typeof width === 'number' &&
    typeof height === 'number' &&
    height > 0 &&
    (width / height > 3.8 || height / width > 3.8)
  ) {
    return false;
  }
  return true;
}

export function classifyVisualKind(url: string): 'reference' | 'diagram' {
  return DIAGRAM_NAME_PATTERNS.some((pattern) => pattern.test(url))
    ? 'diagram'
    : 'reference';
}

function setCachedCandidates(
  key: string,
  value: Array<Omit<WikiCandidate, 'score'>>
): void {
  if (queryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = queryCache.keys().next().value;
    if (oldestKey) {
      queryCache.delete(oldestKey);
    }
  }
  queryCache.set(key, value);
}

interface WikiSearchPage {
  index?: number;
  title?: string;
  thumbnail?: {
    source?: string;
    width?: number;
    height?: number;
  };
}

async function fetchWikipediaCandidatesRaw(
  query: string
): Promise<Array<Omit<WikiCandidate, 'score'>>> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const cached = queryCache.get(normalized);
  if (cached) return cached;

  const url =
    `https://en.wikipedia.org/w/api.php?action=query&format=json` +
    `&generator=search&gsrsearch=${encodeURIComponent(query.trim())}` +
    `&gsrlimit=6&prop=pageimages&piprop=thumbnail&pithumbsize=900&pilimit=6`;

  try {
    const response = await fetch(url, {
      headers: WIKI_HEADERS,
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return [];
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('json')) return [];

    const data = (await response.json()) as {
      query?: { pages?: Record<string, WikiSearchPage> };
    };
    const pages = Object.values(data.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 99) - (b.index ?? 99)
    );

    const candidates: Array<Omit<WikiCandidate, 'score'>> = [];
    for (const page of pages) {
      const thumbUrl = page.thumbnail?.source;
      const pageTitle = page.title ?? '';
      if (
        thumbUrl &&
        isAcceptableWikiThumbnail(
          thumbUrl,
          page.thumbnail?.width,
          page.thumbnail?.height
        )
      ) {
        const kind = classifyVisualKind(thumbUrl);
        candidates.push({
          imageUrl: thumbUrl,
          pageTitle,
          sourceLabel: pageTitle
            ? `Wikipedia · ${pageTitle}`
            : kind === 'diagram'
              ? 'Educational Diagram'
              : 'Topic Visual',
          kind,
        });
      }
    }

    setCachedCandidates(normalized, candidates);
    return candidates;
  } catch {
    return [];
  }
}

async function findBestTopicCandidate(
  query: string,
  coreTopic: string,
  topicKeywords: string[],
  usedUrls: Set<string>
): Promise<WikiCandidate | null> {
  const queryKeywords = extractTopicKeywords(query);
  const queriesToTry = [query.trim()];
  if (
    coreTopic &&
    !query.toLowerCase().includes(coreTopic.toLowerCase()) &&
    queryKeywords.length <= 2
  ) {
    queriesToTry.unshift(`${coreTopic} ${query.trim()}`);
  } else if (coreTopic && query.toLowerCase() !== coreTopic.toLowerCase()) {
    queriesToTry.push(coreTopic);
  }

  let best: WikiCandidate | null = null;

  for (const q of queriesToTry) {
    const rawCandidates = await fetchWikipediaCandidatesRaw(q);
    for (const candidate of rawCandidates) {
      const canonical = candidate.imageUrl.split('?')[0];
      if (usedUrls.has(canonical)) continue;

      const score = scoreWikiCandidateRelevance(
        candidate.pageTitle,
        candidate.imageUrl,
        queryKeywords,
        topicKeywords
      );

      // Require clear keyword relevance to either the query or the core topic
      const minRequiredScore = topicKeywords.length > 0 || queryKeywords.length > 0 ? 3 : 1;
      if (score >= minRequiredScore && (!best || score > best.score)) {
        best = { ...candidate, score };
      }
    }
    if (best && best.score >= 5) {
      break;
    }
  }

  return best;
}

export async function resolveTopicImages(
  suggestions: VisualSuggestionInput[],
  topicTitle: string
): Promise<TopicImage[]> {
  const limited = suggestions.slice(0, 3);
  const coreTopic = cleanTopicTitle(topicTitle) || topicTitle.trim();
  const topicKeywords = extractTopicKeywords(coreTopic);
  const usedUrls = new Set<string>();
  const results: TopicImage[] = [];

  for (let i = 0; i < limited.length; i += 1) {
    const item = limited[i];
    const rawQuery = item.searchQuery?.trim() || item.title?.trim() || coreTopic;
    const query = i === 0 && coreTopic ? `${coreTopic}` : rawQuery;
    const wasCached = queryCache.has(query.toLowerCase());

    let picked = await findBestTopicCandidate(
      i === 0 ? rawQuery : query,
      coreTopic,
      topicKeywords,
      usedUrls
    );
    if (!picked && i === 0 && coreTopic && rawQuery.toLowerCase() !== coreTopic.toLowerCase()) {
      picked = await findBestTopicCandidate(coreTopic, coreTopic, topicKeywords, usedUrls);
    }

    if (picked) {
      usedUrls.add(picked.imageUrl.split('?')[0]);
      results.push({
        id: `visual-${i + 1}`,
        title: item.title.trim(),
        caption: item.caption.trim(),
        searchQuery: rawQuery,
        imageUrl: picked.imageUrl,
        sourceLabel: picked.sourceLabel,
        kind: picked.kind,
        keyLabels: item.keyLabels?.filter(Boolean).slice(0, 4),
      });
    } else {
      results.push({
        id: `visual-${i + 1}`,
        title: item.title.trim(),
        caption: item.caption.trim(),
        searchQuery: rawQuery,
        imageUrl: buildConceptDiagramSvgDataUrl({
          title: item.title.trim() || coreTopic || topicTitle,
          subtitle: item.caption.trim(),
          keyLabels: item.keyLabels,
          variantIndex: i,
        }),
        sourceLabel: 'Concept Diagram',
        kind: 'diagram',
        keyLabels: item.keyLabels?.filter(Boolean).slice(0, 4),
      });
    }

    if (!wasCached && i < limited.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 110));
    }
  }

  return results;
}
