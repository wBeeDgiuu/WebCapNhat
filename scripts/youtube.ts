import crypto from 'node:crypto';
import type { GoogleGenAI } from '@google/genai';
import type { GroundedSource, YouTubeFilm } from '../src/shared/types.ts';
import { GEMINI_MODEL } from './gemini.ts';
import {
  VIETNAM_TZ, buildTrendSeries, extractJsonPayload, extractUrlCitations, extractYouTubeVideoId,
  getDateKeyInVietnam, getTimeLabelInVietnam, sanitizeText, sanitizeUrl, toSafeNumber,
} from './helpers.ts';

export async function fetchYouTubeDirectApi(period: 'day' | 'month'): Promise<YouTubeFilm[] | null> {
  const ytKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!ytKey) return null;

  const now = new Date();
  const afterDate =
    period === 'day'
      ? new Date(now.getTime() - 24 * 60 * 60 * 1000)
      : new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
  searchUrl.searchParams.set('part', 'snippet');
  searchUrl.searchParams.set('type', 'video');
  searchUrl.searchParams.set('q', 'AI short film OR AI movie cinema 4K');
  searchUrl.searchParams.set('order', 'viewCount');
  searchUrl.searchParams.set('videoDuration', 'medium');
  searchUrl.searchParams.set('maxResults', '12');
  searchUrl.searchParams.set('publishedAfter', afterDate.toISOString());
  searchUrl.searchParams.set('key', ytKey);

  const searchRes = await fetch(searchUrl.toString());
  if (!searchRes.ok) return null;
  const searchData = (await searchRes.json()) as {
    items?: Array<{ id?: { videoId?: string } }>;
  };
  const ids = (searchData.items ?? [])
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id))
    .slice(0, 10);
  if (ids.length === 0) return null;

  const videosUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
  videosUrl.searchParams.set('part', 'snippet,statistics,contentDetails');
  videosUrl.searchParams.set('id', ids.join(','));
  videosUrl.searchParams.set('key', ytKey);

  const videosRes = await fetch(videosUrl.toString());
  if (!videosRes.ok) return null;
  const videosData = (await videosRes.json()) as {
    items?: Array<{
      id: string;
      snippet: {
        title: string;
        channelTitle: string;
        description: string;
        publishedAt: string;
        thumbnails?: { maxres?: { url: string }; high?: { url: string } };
      };
      statistics: { viewCount?: string; likeCount?: string };
      contentDetails: { duration?: string };
    }>;
  };

  const todayKey = getDateKeyInVietnam();
  const films: YouTubeFilm[] = (videosData.items ?? []).slice(0, 10).map((item, idx) => {
    const views = toSafeNumber(item.statistics.viewCount, 0);
    const likes = toSafeNumber(item.statistics.likeCount, 0);
    const rawDuration = item.contentDetails.duration ?? 'PT5M';
    const match = rawDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    const hrs = match?.[1] ? `${match[1]}:` : '';
    const mins = match?.[2] ? match[2].padStart(hrs ? 2 : 1, '0') : '0';
    const secs = match?.[3] ? match[3].padStart(2, '0') : '00';
    const pubDate = new Date(item.snippet.publishedAt);
    const isNewToday = getDateKeyInVietnam(pubDate) === todayKey;
    const score = Math.round(views + likes * 12);

    return {
      id: `yt-${period}-${item.id}`,
      title: sanitizeText(item.snippet.title, 'AI Short Film'),
      channel: sanitizeText(item.snippet.channelTitle, 'YouTube Creator'),
      genre: 'Phim AI 16:9',
      aspectRatio: '16:9',
      period,
      views,
      likes,
      popularityScore: score,
      rank: idx + 1,
      prevRank: idx + 1,
      duration: `${hrs}${mins}:${secs}`,
      publishedAt: item.snippet.publishedAt,
      publishedLabel: isNewToday
        ? `Hôm nay ${getTimeLabelInVietnam(item.snippet.publishedAt)}`
        : new Intl.DateTimeFormat('vi-VN', { timeZone: VIETNAM_TZ }).format(pubDate),
      url: `https://www.youtube.com/watch?v=${item.id}`,
      thumbnailUrl: item.snippet.thumbnails?.maxres?.url ?? item.snippet.thumbnails?.high?.url,
      summary: sanitizeText(item.snippet.description, 'Phim ngắn AI khung hình ngang 16:9 trên YouTube.').slice(0, 240),
      trendPoints: buildTrendSeries(score || 100, item.id),
      isNewToday,
      sources: [{ title: 'YouTube Data API v3', url: `https://www.youtube.com/watch?v=${item.id}` }],
    };
  });

  films.sort((a, b) => b.popularityScore - a.popularityScore || b.views - a.views);
  return films.slice(0, 10).map((f, i) => ({ ...f, rank: i + 1, prevRank: i + 1 }));
}

export async function fetchYouTubeFromGemini(ai: GoogleGenAI, todayKey: string, previous: { daily: YouTubeFilm[]; monthly: YouTubeFilm[] }): Promise<{
  daily: YouTubeFilm[];
  monthly: YouTubeFilm[];
  sources: GroundedSource[];
}> {
  const prompt = [
    `Hôm nay là ngày ${todayKey} (múi giờ Việt Nam UTC+7).`,
    `Hãy tìm trên web các video PHIM AI / AI SHORT FILM định dạng ngang 16:9 (KHÔNG lấy YouTube Shorts dọc 9:16) đang nổi tiếng và mới nhất trên YouTube:`,
    `1) Đúng 10 phim AI 16:9 nổi tiếng nhất TRONG NGÀY (hoặc mới bùng nổ gần nhất trong ngày).`,
    `2) Đúng 10 phim AI 16:9 nổi tiếng nhất TRONG THÁNG.`,
    `Ưu tiên tên phim thật, kênh thật (ví dụ các kênh phim AI nổi tiếng, Curious Refuge, Sora/Veo/Runway/Kling AI film showcases, viral AI cinema trailers/short films).`,
    `Chỉ trả về duy nhất một khối JSON hợp lệ đúng cấu trúc sau (không thêm giải thích ngoài JSON):`,
    `{`,
    `  "daily": [`,
    `    { "title": "...", "channel": "...", "genre": "Khoa học viễn tưởng / Giả tưởng / Cổ trang / Hành động...", "views": 125000, "likes": 8200, "duration": "06:42", "publishedAt": "${todayKey}T09:30:00+07:00", "url": "https://www.youtube.com/watch?v=...", "summary": "Tóm tắt ngắn tiếng Việt 1-2 câu." }`,
    `  ],`,
    `  "monthly": [`,
    `    { "title": "...", "channel": "...", "genre": "...", "views": 980000, "likes": 45000, "duration": "08:15", "publishedAt": "${todayKey}T00:00:00+07:00", "url": "https://www.youtube.com/watch?v=...", "summary": "Tóm tắt ngắn tiếng Việt 1-2 câu." }`,
    `  ]`,
    `}`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    input: prompt,
    tools: [{ type: 'google_search' }],
    store: false,
    generation_config: { thinking_level: 'low' },
  });

  const sources = extractUrlCitations(interaction);
  const rawText = interaction.output_text?.trim() ?? '';
  if (!rawText) {
    throw new Error('Không nhận được phản hồi dữ liệu YouTube từ tìm kiếm web.');
  }
  const parsed = extractJsonPayload(rawText) as {
    daily?: Array<Record<string, unknown>>;
    monthly?: Array<Record<string, unknown>>;
  };

  const mapList = (items: Array<Record<string, unknown>>, period: 'day' | 'month'): YouTubeFilm[] => {
    const prevList = period === 'day' ? previous.daily : previous.monthly;
    const prevRanks = new Map(prevList.map((item) => [item.title.toLowerCase(), item.rank]));

    const mapped = items.slice(0, 10).map((entry, idx) => {
      const title = sanitizeText(entry.title, `Phim AI #${idx + 1}`);
      const channel = sanitizeText(entry.channel, 'AI Cinema Creator');
      const rawUrl = sanitizeUrl(
        entry.url,
        `https://www.youtube.com/results?search_query=${encodeURIComponent(title)}`
      );
      const videoId = extractYouTubeVideoId(rawUrl);
      const views = toSafeNumber(entry.views, 0);
      const likes = toSafeNumber(entry.likes, 0);
      const popularityScore = Math.max(1, Math.round(views + likes * 14));
      const publishedAt = sanitizeText(entry.publishedAt, new Date().toISOString());
      const pubDate = new Date(publishedAt);
      const validIso = Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString();
      const isNewToday = getDateKeyInVietnam(new Date(validIso)) === todayKey;

      return {
        id: `yt-${period}-${videoId ?? idx + 1}-${crypto.createHash('sha1').update(title).digest('hex').slice(0, 6)}`,
        title,
        channel,
        genre: sanitizeText(entry.genre, 'Phim AI 16:9'),
        aspectRatio: '16:9' as const,
        period,
        views,
        likes,
        popularityScore,
        rank: idx + 1,
        prevRank: prevRanks.get(title.toLowerCase()) ?? idx + 1,
        duration: sanitizeText(entry.duration, '05:00'),
        publishedAt: validIso,
        publishedLabel: isNewToday
          ? `Hôm nay ${getTimeLabelInVietnam(validIso)}`
          : new Intl.DateTimeFormat('vi-VN', { timeZone: VIETNAM_TZ }).format(new Date(validIso)),
        url: rawUrl,
        thumbnailUrl: undefined,
        summary: sanitizeText(entry.summary, 'Phim ngắn AI khung hình rộng 16:9 đang được quan tâm trên YouTube.'),
        trendPoints: buildTrendSeries(popularityScore, `${period}-${title}`),
        isNewToday,
        sources: sources.slice(0, 3),
      };
    });

    mapped.sort((a, b) => b.popularityScore - a.popularityScore || b.views - a.views);
    return mapped.slice(0, 10).map((f, i) => ({ ...f, rank: i + 1 }));
  };

  return {
    daily: mapList(Array.isArray(parsed.daily) ? parsed.daily : [], 'day'),
    monthly: mapList(Array.isArray(parsed.monthly) ? parsed.monthly : [], 'month'),
    sources,
  };
}

