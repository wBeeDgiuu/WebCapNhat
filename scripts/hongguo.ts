// Đọc bảng "phim AI mới ra" trên trang web công khai của Hongguo (không cần key).
// Bảng này gồm phim phát hành trong khoảng 3 ngày gần nhất.
import type { HongguoDrama } from '../src/shared/types.ts';
import { appendTrend, cleanText, formatVietnam, getDateKeyInVietnam } from './helpers.ts';

// ===== Chỗ chỉnh sửa =====
const CHART_URL = 'https://hongguoduanju.com/rank/new-ai-drama';
const KEEP_DAYS = 7;
const GENRE_VI: Record<string, string> = {
  都市: 'Đô thị', 穿越: 'Xuyên không', 重生: 'Trọng sinh', 系统: 'Hệ thống', 玄幻: 'Huyền huyễn',
  奇幻: 'Kỳ ảo', 仙侠: 'Tiên hiệp', 古装: 'Cổ trang', 爱情: 'Ngôn tình', 甜宠: 'Ngọt sủng',
  逆袭: 'Nghịch tập', 脑洞: 'Não động', 校园: 'Học đường', 悬疑: 'Trinh thám', 末世: 'Mạt thế',
  战神: 'Chiến thần', 总裁: 'Tổng tài', 复仇: 'Báo thù', 科幻: 'Khoa học viễn tưởng', 现代: 'Hiện đại',
};

type Raw = Record<string, unknown>;

/** Lấy object JSON bắt đầu tại vị trí `start` (đếm ngoặc, bỏ qua ngoặc trong chuỗi). */
function readJson(text: string, start: number): unknown {
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  return null;
}

function findList(node: unknown): Raw[] | null {
  if (!node || typeof node !== 'object') return null;
  for (const [key, value] of Object.entries(node)) {
    if (/^rank_?(list|data)$/i.test(key) && Array.isArray(value) && value.length) return value as Raw[];
    const found = findList(value);
    if (found) return found;
  }
  return null;
}

export function parseChart(html: string): Raw[] {
  const marker = html.search(/_ROUTER_DATA\s*[=:]/);
  const data = marker >= 0 ? readJson(html, html.indexOf('{', marker)) : null;
  const list = findList(data);
  if (!list) throw new Error('Không đọc được bảng xếp hạng Hongguo (trang đổi cấu trúc hoặc bị chặn).');
  return list;
}

const first = (raw: Raw, ...keys: string[]): unknown =>
  keys.map((k) => raw[k]).find((v) => v !== undefined && v !== null && v !== '');

/** "7995万热度" -> 79950000 */
export function parseHeat(value: unknown): number {
  const m = String(value ?? '').replace(/,/g, '').match(/([\d.]+)\s*([万亿])?/);
  return m ? Math.round(Number(m[1]) * (m[2] === '亿' ? 1e8 : m[2] === '万' ? 1e4 : 1)) : 0;
}

function parseDate(value: unknown): string | null {
  if (value === undefined) return null;
  const n = Number(value);
  const date = Number.isFinite(n) ? new Date(n < 1e12 ? n * 1000 : n) : new Date(String(value));
  return Number.isNaN(date.getTime()) || date.getFullYear() < 2020 ? null : date.toISOString();
}

export async function fetchHongguo(previous: HongguoDrama[]): Promise<HongguoDrama[]> {
  const res = await fetch(CHART_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'zh-CN,zh;q=0.9' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Hongguo trả về mã ${res.status}.`);
  return buildDramas(parseChart(await res.text()), previous);
}

export function buildDramas(list: Raw[], previous: HongguoDrama[], now = new Date()): HongguoDrama[] {
  const old = new Map(previous.map((d) => [d.id, d]));
  const firstRun = previous.length === 0;
  const todayKey = getDateKeyInVietnam(now);
  const merged = new Map(old);

  for (const item of list) {
    const raw = (item.seriesInfo ?? item.series_info ?? item) as Raw;
    const sid = first(raw, 'seriesId', 'series_id', 'book_id', 'id');
    const title = cleanText(first(raw, 'title', 'series_name', 'seriesName', 'name', 'book_name'));
    if (!sid || !title) continue;

    const id = `hg-${sid}`;
    const before = old.get(id);
    const posted = parseDate(first(raw, 'publishTime', 'publish_time', 'onlineTime', 'online_time', 'firstOnlineTime', 'createTime', 'create_time'));
    // Không có ngày đăng -> dùng ngày đầu tiên thấy trên bảng. Lần chạy đầu thì chưa biết chính xác.
    const releasedAt = posted ?? before?.releasedAt ?? now.toISOString();
    const dateKnown = posted !== null || (before ? before.dateKnown : !firstRun);
    const tags = (first(raw, 'genres', 'tags', 'categories', 'genre') ?? []) as unknown;
    const tag = cleanText(
      Array.isArray(tags)
        ? (typeof tags[0] === 'object' ? (tags[0] as Raw)?.name ?? (tags[0] as Raw)?.tag_name : tags[0])
        : String(tags).split(/[,，、\s]/)[0],
      'Khác');
    const heatIndex = parseHeat(first(raw, 'heat', 'heatText', 'hotScoreText', 'hot_score'));
    const url = `https://hongguoduanju.com/detail?series_id=${encodeURIComponent(String(sid))}`;
    const cover = cleanText(first(raw, 'coverUrl', 'cover_url', 'cover', 'thumb_url'));

    merged.set(id, {
      id,
      titleVi: title,
      titleZh: title,
      genre: GENRE_VI[tag] ?? tag,
      aspectRatio: '16:9',
      episodes: Number(first(raw, 'episodeCount', 'episode_cnt', 'total_episodes') ?? 0),
      heatIndex,
      rank: before?.rank ?? 0,
      prevRank: before?.rank ?? 0,
      releasedAt,
      releasedDateKey: getDateKeyInVietnam(new Date(releasedAt)),
      dateKnown,
      releasedTimeLabel: '',
      isToday: false,
      isPopularToday: false,
      isPopularMonth: true,
      statusLabel: '',
      url,
      posterUrl: cover.startsWith('http') ? cover : undefined,
      summary: cleanText(first(raw, 'description', 'intro', 'series_intro'), 'Phim AI mới trên Hongguo.'),
      trendPoints: appendTrend(before?.trendPoints, heatIndex),
      sources: [{ title: 'Bảng AI mới ra · Hongguo', url: CHART_URL }],
    });
  }

  // Chỉ giữ 7 ngày gần nhất, rồi xếp hạng theo độ nổi, bằng nhau thì theo độ mới
  const recent = [...merged.values()]
    .filter((d) => now.getTime() - Date.parse(d.releasedAt) <= KEEP_DAYS * 86_400_000)
    .sort((a, b) => b.heatIndex - a.heatIndex || Date.parse(b.releasedAt) - Date.parse(a.releasedAt));
  const hotToday = new Set(
    recent.filter((d) => d.dateKnown && d.releasedDateKey === todayKey).slice(0, 10).map((d) => d.id));

  return recent.map((d, i) => {
    const isToday = d.dateKnown && d.releasedDateKey === todayKey;
    const label = d.dateKnown ? formatVietnam(d.releasedAt) : 'Mới ra gần đây';
    return {
      ...d,
      prevRank: d.prevRank || i + 1,
      rank: i + 1,
      isToday,
      isPopularToday: hotToday.has(d.id),
      releasedTimeLabel: label,
      statusLabel: label,
    };
  });
}
