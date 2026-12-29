// Chạy 1 lần: lấy dữ liệu mới -> ghi public/data/feed.json
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import type { FeedSnapshot, SyncStatus } from '../src/shared/types.ts';
import { fetchHongguo } from './hongguo.ts';
import { buildFeedSnapshot, catalogFromFeed, type Catalog } from './snapshot.ts';
import { fetchYouTube } from './youtube.ts';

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

async function main(): Promise<void> {
  const catalog: Catalog = catalogFromFeed(await loadPreviousFeed());
  const errors: string[] = [];
  let updated = false;

  const step = async (run: () => Promise<void>) => {
    try {
      await run();
      updated = true;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  };

  if (process.env.YOUTUBE_API_KEY?.trim()) {
    await step(async () => {
      catalog.youtubeDaily = await fetchYouTube('day', catalog.youtubeDaily);
      catalog.youtubeMonthly = await fetchYouTube('month', catalog.youtubeMonthly);
    });
  } else {
    errors.push('Chưa có YOUTUBE_API_KEY nên chưa tìm được video YouTube.');
  }

  await step(async () => {
    catalog.hongguoDramas = await fetchHongguo(catalog.hongguoDramas);
  });

  if (updated) {
    catalog.lastSyncedAt = new Date().toISOString();
    catalog.syncMode = process.env.YOUTUBE_API_KEY ? 'youtube_api' : 'web';
  }
  catalog.groundedSources = [{ title: 'Hongguo · AI mới ra', url: 'https://hongguoduanju.com/rank/new-ai-drama' }];

  const status: SyncStatus = !updated && errors.length ? 'error' : 'ready';
  const feed = buildFeedSnapshot(catalog, status, errors.join(' ') || null);
  fs.mkdirSync(path.dirname(FEED_FILE), { recursive: true });
  fs.writeFileSync(FEED_FILE, JSON.stringify(feed, null, 2), 'utf8');

  for (const e of errors) console.warn('[sync]', e);
  console.log('[sync] Đã ghi', FEED_FILE, feed.counts);
}

await main();
