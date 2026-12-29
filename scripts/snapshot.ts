import type {
  FeedSnapshot, GroundedSource, HongguoDrama, SyncStatus, YouTubeFilm,
} from '../src/shared/types.ts';
import { getDateKeyInVietnam } from './helpers.ts';

export interface Catalog {
  lastSyncedAt: string | null;
  syncMode: FeedSnapshot['syncMode'];
  youtubeDaily: YouTubeFilm[];
  youtubeMonthly: YouTubeFilm[];
  hongguoDramas: HongguoDrama[];
  groundedSources: GroundedSource[];
}

/** Dựng lại dữ liệu cũ từ feed.json lần trước (để giữ phim và thứ hạng khi đồng bộ lỗi). */
export function catalogFromFeed(feed: Partial<FeedSnapshot> | null): Catalog {
  const dramas = new Map<string, HongguoDrama>();
  for (const d of [...(feed?.hongguoPopularMonth ?? []), ...(feed?.hongguoPopularToday ?? [])]) {
    dramas.set(d.id, d);
  }
  const todayKey = getDateKeyInVietnam();
  return {
    lastSyncedAt: feed?.lastSyncedAt ?? null,
    syncMode: feed?.syncMode ?? 'none',
    youtubeDaily: feed?.youtubeDaily ?? [],
    youtubeMonthly: feed?.youtubeMonthly ?? [],
    hongguoDramas: [...dramas.values()].map((d) => ({ ...d, isToday: d.releasedDateKey === todayKey })),
    groundedSources: feed?.groundedSources ?? [],
  };
}

function sortHongguoToday(dramas: HongguoDrama[]): HongguoDrama[] {
  return [...dramas]
    .sort((a, b) => {
      if (b.heatIndex !== a.heatIndex) return b.heatIndex - a.heatIndex;
      return new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime();
    })
    .map((d, idx) => ({ ...d, rank: idx + 1 }));
}

export function buildFeedSnapshot(
  catalog: Catalog,
  syncStatus: SyncStatus,
  syncError: string | null
): FeedSnapshot {
  const todayKey = getDateKeyInVietnam();
  const youtubeDaily = [...catalog.youtubeDaily]
    .sort((a, b) => b.popularityScore - a.popularityScore || b.views - a.views)
    .slice(0, 10)
    .map((f, i) => ({ ...f, rank: i + 1 }));

  const youtubeMonthly = [...catalog.youtubeMonthly]
    .sort((a, b) => b.popularityScore - a.popularityScore || b.views - a.views)
    .slice(0, 10)
    .map((f, i) => ({ ...f, rank: i + 1 }));

  // STRICT: Only films released today for hongguoAllToday — take ALL of them (no cap of 10!)
  const hongguoAllToday = sortHongguoToday(
    catalog.hongguoDramas.filter((d) => d.isToday && d.releasedDateKey === todayKey)
  );

  const hongguoPopularNewToday = sortHongguoToday(
    hongguoAllToday.filter((d) => d.isPopularToday)
  );

  const hongguoPopularToday = [...catalog.hongguoDramas]
    .filter((d) => d.isPopularToday || d.isToday)
    .sort((a, b) => b.heatIndex - a.heatIndex || new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime())
    .map((d, i) => ({ ...d, rank: i + 1 }));

  const hongguoPopularMonth = [...catalog.hongguoDramas]
    .filter((d) => d.isPopularMonth || !d.isToday || d.isPopularToday)
    .sort((a, b) => b.heatIndex - a.heatIndex)
    .map((d, i) => ({ ...d, rank: i + 1 }));

  return {
    serverTime: new Date().toISOString(),
    todayDateKey: todayKey,
    lastSyncedAt: catalog.lastSyncedAt,
    syncStatus,
    syncError,
    syncMode: catalog.syncMode,
    youtubeDaily,
    youtubeMonthly,
    hongguoAllToday,
    hongguoPopularNewToday,
    hongguoPopularToday,
    hongguoPopularMonth,
    groundedSources: catalog.groundedSources.slice(0, 12),
    counts: {
      youtubeDaily: youtubeDaily.length,
      youtubeMonthly: youtubeMonthly.length,
      hongguoAllToday: hongguoAllToday.length,
      hongguoPopularNewToday: hongguoPopularNewToday.length,
      hongguoPopularToday: hongguoPopularToday.length,
      hongguoPopularMonth: hongguoPopularMonth.length,
    },
  };
}

