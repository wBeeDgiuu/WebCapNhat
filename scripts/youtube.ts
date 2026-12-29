// Tìm video AI 16:9 đang hot bằng YouTube Data API v3 (key miễn phí)
import type { YouTubeFilm } from '../src/shared/types.ts';
import { appendTrend, cleanText, formatVietnam, getDateKeyInVietnam } from './helpers.ts';

// ===== Chỗ chỉnh sửa =====
const SEARCH_QUERY = 'AI short film|AI movie|AI cinematic film|phim AI';
const MAX_VIDEOS = 25;
const MIN_SECONDS = 61; // bỏ video quá ngắn (Shorts)

interface VideoItem {
  id: string;
  snippet: {
    title: string; channelTitle: string; description: string; publishedAt: string;
    liveBroadcastContent?: string;
    thumbnails?: { maxres?: { url: string }; high?: { url: string } };
  };
  statistics: { viewCount?: string; likeCount?: string };
  contentDetails: { duration?: string };
  player?: { embedWidth?: string | number; embedHeight?: string | number };
}

async function api<T>(endpoint: string, params: Record<string, string>): Promise<T> {
  const url = new URL(`https://www.googleapis.com/youtube/v3/${endpoint}`);
  url.search = new URLSearchParams({ ...params, key: process.env.YOUTUBE_API_KEY!.trim() }).toString();
  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube API trả về mã ${res.status}. Kiểm tra key hoặc hạn mức trong ngày.`);
  return (await res.json()) as T;
}

function toSeconds(iso = ''): number {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  return m ? Number(m[1] ?? 0) * 86400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0) : 0;
}

function formatDuration(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

function isLandscape16x9(video: VideoItem): boolean {
  const ratio = Number(video.player?.embedWidth) / Number(video.player?.embedHeight);
  return Math.abs(ratio - 16 / 9) < 0.05;
}

/** period: 'day' = 24 giờ qua, 'month' = 7 ngày qua (giữ tên cũ cho giao diện) */
export async function fetchYouTube(period: 'day' | 'month', previous: YouTubeFilm[]): Promise<YouTubeFilm[]> {
  const days = period === 'day' ? 1 : 7;
  const search = await api<{ items?: Array<{ id?: { videoId?: string } }> }>('search', {
    part: 'id', type: 'video', q: SEARCH_QUERY, order: 'viewCount', maxResults: '50',
    videoDefinition: 'high',
    publishedAfter: new Date(Date.now() - days * 86_400_000).toISOString(),
  });
  const ids = (search.items ?? []).flatMap((i) => i.id?.videoId ?? []);
  if (!ids.length) return [];

  // maxWidth khiến API trả embedWidth/embedHeight đúng tỉ lệ khung hình của video
  const videos = await api<{ items?: VideoItem[] }>('videos', {
    part: 'snippet,statistics,contentDetails,player', id: ids.join(','), maxWidth: '1280',
  });
  const old = new Map(previous.map((f) => [f.id, f]));

  return (videos.items ?? [])
    .filter((v) =>
      v.snippet.liveBroadcastContent !== 'live' &&
      toSeconds(v.contentDetails.duration) >= MIN_SECONDS &&
      isLandscape16x9(v))
    .map((v) => {
      const views = Number(v.statistics.viewCount ?? 0);
      const likes = Number(v.statistics.likeCount ?? 0);
      return { v, views, likes, score: views + likes * 12 };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_VIDEOS)
    .map(({ v, views, likes, score }, i): YouTubeFilm => {
      const id = `yt-${period}-${v.id}`;
      const url = `https://www.youtube.com/watch?v=${v.id}`;
      return {
        id,
        title: cleanText(v.snippet.title, 'AI Short Film'),
        channel: cleanText(v.snippet.channelTitle, 'YouTube'),
        genre: 'Phim AI 16:9',
        aspectRatio: '16:9',
        period,
        views,
        likes,
        popularityScore: score,
        rank: i + 1,
        prevRank: old.get(id)?.rank ?? i + 1,
        duration: formatDuration(toSeconds(v.contentDetails.duration)),
        publishedAt: v.snippet.publishedAt,
        publishedLabel: formatVietnam(v.snippet.publishedAt),
        url,
        thumbnailUrl: v.snippet.thumbnails?.maxres?.url ?? v.snippet.thumbnails?.high?.url,
        summary: cleanText(v.snippet.description, 'Phim AI trên YouTube.').slice(0, 240),
        trendPoints: appendTrend(old.get(id)?.trendPoints, score),
        isNewToday: getDateKeyInVietnam(new Date(v.snippet.publishedAt)) === getDateKeyInVietnam(),
        sources: [{ title: 'YouTube', url }],
      };
    });
}
