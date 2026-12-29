// Chạy 1 lần: lấy dữ liệu mới -> ghi public/data/feed.json
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import type { FeedSnapshot, GroundedSource, SyncStatus } from '../src/shared/types.ts';
import { createGeminiClient } from './gemini.ts';
import { getDateKeyInVietnam } from './helpers.ts';
import { fetchHongguoFromGemini } from './hongguo.ts';
import { buildFeedSnapshot, catalogFromFeed, type Catalog } from './snapshot.ts';
import { fetchYouTubeDirectApi, fetchYouTubeFromGemini } from './youtube.ts';

const FEED_FILE = path.resolve('public/data/feed.json');

async function loadPreviousFeed(): Promise<Partial<FeedSnapshot> | null> {
  try {
    if (fs.existsSync(FEED_FILE)) return JSON.parse(fs.readFileSync(FEED_FILE, 'utf8'));
    const url = process.env.PREVIOUS_FEED_URL; // trên GitHub Actions: feed đang chạy trên Pages
    if (url) {
      const res = await fetch(url);
      if (res.ok) return (await res.json()) as FeedSnapshot;
    }
  } catch (err) {
    console.warn('[sync] Không đọc được dữ liệu cũ:', err);
  }
  return null;
}

function formatUpstreamSyncError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED') || raw.toLowerCase().includes('quota')) {
    return 'Hạn mức tìm kiếm AI tạm thời bị giới hạn (429). Bạn có thể kiểm tra hạn mức hoặc chọn khóa API có thanh toán rồi chạy lại đồng bộ.';
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return 'Khóa API chưa hợp lệ hoặc chưa đủ quyền. Vui lòng kiểm tra khóa trong file .env hoặc GitHub Secrets.';
  }
  return raw.slice(0, 260) || 'Lỗi không xác định khi đồng bộ dữ liệu.';
}

async function main(): Promise<void> {
  const catalog: Catalog = catalogFromFeed(await loadPreviousFeed());
  const todayKey = getDateKeyInVietnam();
  const ai = createGeminiClient();
  const errors: string[] = [];
  const sources: GroundedSource[] = [];
  let updated = false;

  const [daily, monthly] = await Promise.all([
    fetchYouTubeDirectApi('day').catch(() => null),
    fetchYouTubeDirectApi('month').catch(() => null),
  ]);
  if (daily) catalog.youtubeDaily = daily;
  if (monthly) catalog.youtubeMonthly = monthly;
  if (daily || monthly) updated = true;

  if (!ai) {
    errors.push('Chưa có GEMINI_API_KEY nên chưa tìm được phim mới.');
  } else {
    // Chạy lần lượt để tránh vượt giới hạn tần suất
    if (!daily || !monthly) {
      try {
        const res = await fetchYouTubeFromGemini(ai, todayKey, {
          daily: catalog.youtubeDaily,
          monthly: catalog.youtubeMonthly,
        });
        if (!daily && res.daily.length) catalog.youtubeDaily = res.daily;
        if (!monthly && res.monthly.length) catalog.youtubeMonthly = res.monthly;
        sources.push(...res.sources);
        if (res.daily.length || res.monthly.length) updated = true;
      } catch (err) {
        errors.push(formatUpstreamSyncError(err));
      }
    }
    try {
      const res = await fetchHongguoFromGemini(ai, todayKey, catalog.hongguoDramas);
      if (res.dramas.length) {
        catalog.hongguoDramas = res.dramas;
        updated = true;
      }
      sources.push(...res.sources);
    } catch (err) {
      errors.push(formatUpstreamSyncError(err));
    }
  }

  if (updated) {
    catalog.lastSyncedAt = new Date().toISOString();
    catalog.syncMode = daily || monthly ? 'youtube_api_hybrid' : 'gemini_search';
  }
  if (sources.length) {
    catalog.groundedSources = [...new Map(sources.map((s) => [s.url, s])).values()].slice(0, 12);
  }

  const status: SyncStatus = !updated && errors.length ? 'error' : 'ready';
  const feed = buildFeedSnapshot(catalog, status, errors[0] ?? null);
  fs.mkdirSync(path.dirname(FEED_FILE), { recursive: true });
  fs.writeFileSync(FEED_FILE, JSON.stringify(feed, null, 2), 'utf8');

  for (const e of errors) console.warn('[sync]', e);
  console.log('[sync] Đã ghi', FEED_FILE, feed.counts);
}

await main();
