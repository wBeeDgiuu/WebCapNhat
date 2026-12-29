import crypto from 'node:crypto';
import type { GoogleGenAI } from '@google/genai';
import type { GroundedSource, HongguoDrama } from '../src/shared/types.ts';
import { GEMINI_MODEL } from './gemini.ts';
import {
  VIETNAM_TZ, buildTrendSeries, extractJsonPayload, extractUrlCitations,
  getDateKeyInVietnam, getTimeLabelInVietnam, sanitizeText, sanitizeUrl, toSafeNumber,
} from './helpers.ts';

export async function fetchHongguoFromGemini(ai: GoogleGenAI, todayKey: string, previous: HongguoDrama[]): Promise<{
  dramas: HongguoDrama[];
  sources: GroundedSource[];
}> {
  const prompt = [
    `Hôm nay là ngày ${todayKey} (múi giờ Việt Nam UTC+7).`,
    `Hãy tìm kiếm web các bộ phim ngắn / phim định dạng ngang 16:9 trên nền tảng Hongguo (红果短剧 / 红果免费短剧 / ByteDance Hongguo):`,
    `1) Lấy TẤT CẢ các phim mới ra mắt và đang hot trong ngày ${todayKey} trên Hongguo mà bạn tìm thấy (không giới hạn 10 bộ, hãy liệt kê đầy đủ nhất có thể, phân loại thể loại rõ ràng).`,
    `2) Các phim Hongguo nổi tiếng nhất TRONG NGÀY (热播榜/新剧榜).`,
    `3) Các phim Hongguo nổi tiếng nhất TRONG THÁNG (月榜/飙升榜).`,
    `Đánh dấu chính xác isToday=true chỉ cho phim ra trong ngày ${todayKey}, releasedAt theo định dạng ISO có giờ phát hành (${todayKey}THH:mm:00+07:00), kèm tên tiếng Trung gốc (titleZh), tên dịch tiếng Việt (titleVi) và thể loại tiếng Việt rõ ràng (ví dụ: Ngôn tình, Cổ trang, Tổng tài, Trọng sinh, Huyền huyễn, Hành động, Trinh thám, Đô thị).`,
    `Chỉ trả về duy nhất một khối JSON hợp lệ đúng cấu trúc sau:`,
    `{`,
    `  "dramas": [`,
    `    {`,
    `      "titleVi": "Tên tiếng Việt tự nhiên",`,
    `      "titleZh": "中文剧名",`,
    `      "genre": "Ngôn tình / Cổ trang / Tổng tài / Trọng sinh / Huyền huyễn...",`,
    `      "episodes": 80,`,
    `      "heatIndex": 68500000,`,
    `      "releasedAt": "${todayKey}T14:20:00+07:00",`,
    `      "isToday": true,`,
    `      "isPopularToday": true,`,
    `      "isPopularMonth": false,`,
    `      "url": "https://...",`,
    `      "summary": "Tóm tắt ngắn tiếng Việt 1-2 câu."`,
    `    }`,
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
    throw new Error('Không nhận được phản hồi dữ liệu Hongguo từ tìm kiếm web.');
  }
  const parsed = extractJsonPayload(rawText) as {
    dramas?: Array<Record<string, unknown>>;
  };

  const prevRanks = new Map(previous.map((d) => [d.titleZh.trim(), d.rank]));
  const items = Array.isArray(parsed.dramas) ? parsed.dramas : [];

  const dramas: HongguoDrama[] = items.map((entry, idx) => {
    const titleVi = sanitizeText(entry.titleVi, sanitizeText(entry.titleZh, `Phim Hongguo #${idx + 1}`));
    const titleZh = sanitizeText(entry.titleZh, titleVi);
    const rawReleased = sanitizeText(entry.releasedAt, new Date().toISOString());
    const parsedDate = new Date(rawReleased);
    const validIso = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();
    const dateKey = getDateKeyInVietnam(new Date(validIso));
    const isToday = entry.isToday === true || dateKey === todayKey;
    const heatIndex = toSafeNumber(entry.heatIndex, 0);
    const isPopularToday = entry.isPopularToday === true;
    const isPopularMonth = entry.isPopularMonth === true;
    const statusLabel =
      isToday && isPopularToday
        ? 'Nổi mới hôm nay'
        : isToday
        ? 'Mới ra hôm nay'
        : isPopularToday
        ? 'Nổi trong ngày'
        : 'Nổi trong tháng';

    return {
      id: `hg-${crypto.createHash('sha1').update(`${titleZh}-${titleVi}`).digest('hex').slice(0, 10)}`,
      titleVi,
      titleZh,
      genre: sanitizeText(entry.genre, 'Khác'),
      aspectRatio: '16:9' as const,
      episodes: Math.max(1, toSafeNumber(entry.episodes, 60)),
      heatIndex,
      rank: idx + 1,
      prevRank: prevRanks.get(titleZh) ?? idx + 1,
      releasedAt: validIso,
      releasedDateKey: isToday ? todayKey : dateKey,
      releasedTimeLabel: isToday
        ? `Hôm nay ${getTimeLabelInVietnam(validIso)}`
        : new Intl.DateTimeFormat('vi-VN', { timeZone: VIETNAM_TZ }).format(new Date(validIso)),
      isToday,
      isPopularToday,
      isPopularMonth,
      statusLabel,
      url: sanitizeUrl(
        entry.url,
        `https://www.google.com/search?q=${encodeURIComponent(`${titleZh} 红果短剧`)}`
      ),
      posterUrl: undefined,
      summary: sanitizeText(entry.summary, 'Phim ngắn nổi bật trên nền tảng Hongguo (红果短剧).'),
      trendPoints: buildTrendSeries(heatIndex || 100000, titleZh),
      sources: sources.slice(0, 3),
    };
  });

  dramas.sort((a, b) => {
    if (b.heatIndex !== a.heatIndex) return b.heatIndex - a.heatIndex;
    return new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime();
  });

  return {
    dramas: dramas.map((d, i) => ({ ...d, rank: i + 1 })),
    sources,
  };
}

