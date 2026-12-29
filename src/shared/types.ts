export interface GroundedSource {
  title: string;
  url: string;
}

export interface YouTubeFilm {
  id: string;
  title: string;
  channel: string;
  genre: string;
  aspectRatio: '16:9';
  period: 'day' | 'month';
  views: number;
  likes: number;
  popularityScore: number;
  rank: number;
  prevRank: number;
  duration: string;
  publishedAt: string;
  publishedLabel: string;
  url: string;
  thumbnailUrl?: string;
  summary: string;
  trendPoints: number[];
  isNewToday: boolean;
  sources: GroundedSource[];
}

export interface HongguoDrama {
  id: string;
  titleVi: string;
  titleZh: string;
  genre: string;
  aspectRatio: '16:9';
  episodes: number;
  heatIndex: number;
  rank: number;
  prevRank: number;
  releasedAt: string;
  releasedDateKey: string;
  dateKnown: boolean; // false: không biết chính xác ngày đăng
  releasedTimeLabel: string;
  isToday: boolean;
  isPopularToday: boolean;
  isPopularMonth: boolean;
  statusLabel: string;
  url: string;
  posterUrl?: string;
  summary: string;
  trendPoints: number[];
  sources: GroundedSource[];
}

export type SyncStatus = 'idle' | 'syncing' | 'ready' | 'error';

export interface FeedSnapshot {
  serverTime: string;
  todayDateKey: string;
  lastSyncedAt: string | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  syncMode: 'youtube_api' | 'web' | 'none';
  youtubeDaily: YouTubeFilm[];
  youtubeMonthly: YouTubeFilm[];
  hongguoAllToday: HongguoDrama[];
  hongguoPopularNewToday: HongguoDrama[];
  hongguoPopularToday: HongguoDrama[];
  hongguoPopularMonth: HongguoDrama[];
  groundedSources: GroundedSource[];
  counts: {
    youtubeDaily: number;
    youtubeMonthly: number;
    hongguoAllToday: number;
    hongguoPopularNewToday: number;
    hongguoPopularToday: number;
    hongguoPopularMonth: number;
  };
}

export type ActiveTab = 'overview' | 'youtube' | 'hongguo';

export type SelectedItem =
  | { kind: 'youtube'; item: YouTubeFilm }
  | { kind: 'hongguo'; item: HongguoDrama };
