export const VIETNAM_TZ = 'Asia/Ho_Chi_Minh';
import type { GroundedSource } from '../src/shared/types.ts';

export function getDateKeyInVietnam(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: VIETNAM_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getTimeLabelInVietnam(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Hôm nay';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VIETNAM_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeUrl(raw: unknown, fallback: string): string {
  return isSafeHttpUrl(raw) ? raw.trim() : fallback;
}

export function sanitizeText(raw: unknown, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  return raw.replace(/\s+/g, ' ').trim();
}

export function toSafeNumber(raw: unknown, fallback = 0): number {
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : fallback;
}

export function extractJsonPayload(text: string): unknown {
  const trimmed = text.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const startObj = candidate.indexOf('{');
    const endObj = candidate.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      return JSON.parse(candidate.slice(startObj, endObj + 1));
    }
    const startArr = candidate.indexOf('[');
    const endArr = candidate.lastIndexOf(']');
    if (startArr !== -1 && endArr > startArr) {
      return JSON.parse(candidate.slice(startArr, endArr + 1));
    }
    throw new Error('Could not parse JSON from search grounding response.');
  }
}

export function extractUrlCitations(interaction: {
  steps?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      annotations?: Array<{ type?: string; url?: string; title?: string }>;
    }>;
  }>;
}): GroundedSource[] {
  const seen = new Set<string>();
  const results: GroundedSource[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && isSafeHttpUrl(ann.url) && !seen.has(ann.url)) {
              seen.add(ann.url);
              results.push({
                url: ann.url,
                title: sanitizeText(ann.title, new URL(ann.url).hostname),
              });
            }
          }
        }
      }
    }
  }
  return results;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id && id.length === 11 ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && v.length === 11) return v;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildTrendSeries(baseScore: number, seedStr: string, points = 8): number[] {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const series: number[] = [];
  for (let i = 0; i < points; i++) {
    const ratio = i / (points - 1);
    const wave = (((hash + i * 17) % 11) - 5) * 0.015;
    const value = Math.max(10, Math.round(baseScore * (0.62 + 0.38 * ratio + wave)));
    series.push(value);
  }
  series[points - 1] = Math.max(10, Math.round(baseScore));
  return series;
}

