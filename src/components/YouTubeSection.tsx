import { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, LayoutGrid, List, Search } from 'lucide-react';
import type { YouTubeFilm } from '../shared/types';
import {
  formatCompactNumber,
  getRankDelta,
  getYoutubeFallbackArt,
  isSafeHttpUrl,
} from '../utils/format';
import { MediaThumb } from './MediaThumb';
import { Sparkline } from './Sparkline';

interface YouTubeSectionProps {
  daily: YouTubeFilm[];
  monthly: YouTubeFilm[];
  isLoading: boolean;
  compact?: boolean;
  savedIds: Set<string>;
  onToggleSave: (id: string) => void;
  onSelect: (film: YouTubeFilm) => void;
  onSeeAll?: () => void;
}

export function YouTubeSection({
  daily,
  monthly,
  isLoading,
  compact = false,
  savedIds,
  onToggleSave,
  onSelect,
  onSeeAll,
}: YouTubeSectionProps) {
  const [period, setPeriod] = useState<'day' | 'month'>('day');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>(compact ? 'grid' : 'grid');
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const base = period === 'day' ? daily : monthly;
    const trimmed = query.trim().toLowerCase();
    const filtered = trimmed
      ? base.filter(
          (f) =>
            f.title.toLowerCase().includes(trimmed) ||
            f.channel.toLowerCase().includes(trimmed) ||
            f.genre.toLowerCase().includes(trimmed)
        )
      : base;
    return filtered.slice(0, 10);
  }, [daily, monthly, period, query]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#F59E0B]">YouTube · Khung hình ngang 16:9</p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F5F3EF]">
            Top 10 phim AI nổi tiếng
          </h2>
          <p className="mt-1 text-sm text-[#98A2B3]">
            Sắp xếp theo độ nổi tiếng, giới hạn đúng 10 video định dạng 16:9 cho mỗi kỳ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Khoảng thời gian YouTube AI"
            className="inline-flex rounded-lg border border-white/[0.08] bg-[#12151C] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={period === 'day'}
              onClick={() => setPeriod('day')}
              className={`min-h-[36px] whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
                period === 'day'
                  ? 'bg-[#F5F3EF] text-[#0B0D11]'
                  : 'text-[#98A2B3] hover:text-[#F5F3EF]'
              }`}
            >
              Trong ngày ({daily.slice(0, 10).length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={period === 'month'}
              onClick={() => setPeriod('month')}
              className={`min-h-[36px] whitespace-nowrap rounded-md px-3.5 text-xs font-semibold transition-colors ${
                period === 'month'
                  ? 'bg-[#F5F3EF] text-[#0B0D11]'
                  : 'text-[#98A2B3] hover:text-[#F5F3EF]'
              }`}
            >
              Trong tháng ({monthly.slice(0, 10).length})
            </button>
          </div>

          {!compact && (
            <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#12151C] p-1">
              <button
                type="button"
                aria-label="Xem dạng lưới"
                onClick={() => setViewMode('grid')}
                className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white/[0.12] text-[#F5F3EF]'
                    : 'text-[#98A2B3] hover:text-[#F5F3EF]'
                }`}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Xem dạng bảng"
                onClick={() => setViewMode('table')}
                className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md transition-colors ${
                  viewMode === 'table'
                    ? 'bg-white/[0.12] text-[#F5F3EF]'
                    : 'text-[#98A2B3] hover:text-[#F5F3EF]'
                }`}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>

      {!compact && (
        <div className="relative max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tên phim, kênh hoặc thể loại..."
            className="h-11 w-full rounded-lg border border-white/[0.1] bg-[#12151C] pl-10 pr-4 text-sm text-[#F5F3EF] placeholder:text-[#98A2B3]/70 focus:border-[#E5484D] focus:outline-none"
          />
        </div>
      )}

      {isLoading && list.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: compact ? 4 : 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C]"
            >
              <div className="aspect-video w-full animate-pulse bg-white/[0.05]" />
              <div className="space-y-2.5 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-white/[0.06]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#12151C] p-8 text-center">
          <p className="text-sm font-medium text-[#F5F3EF]">
            {query ? 'Không tìm thấy phim AI phù hợp với từ khóa.' : 'Chưa có danh sách phim AI 16:9.'}
          </p>
          <p className="mt-1 text-xs text-[#98A2B3]">
            {query
              ? 'Hãy xóa từ khóa tìm kiếm hoặc chuyển sang kỳ xem khác.'
              : 'Nhấn “Cập nhật ngay” sau khi hệ thống đồng bộ xong.'}
          </p>
        </div>
      ) : viewMode === 'table' && !compact ? (
        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#12151C] scrollbar-thin">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs font-medium text-[#98A2B3]">
                <th className="py-3 pl-4 pr-3">Hạng</th>
                <th className="px-3 py-3">Phim AI (16:9)</th>
                <th className="px-3 py-3">Kênh</th>
                <th className="px-3 py-3 text-right">Lượt xem</th>
                <th className="px-3 py-3 text-right">Độ nổi</th>
                <th className="px-3 py-3">Xu hướng</th>
                <th className="py-3 pl-3 pr-4 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {list.map((film) => {
                const delta = getRankDelta(film.rank, film.prevRank);
                const saved = savedIds.has(film.id);
                return (
                  <tr
                    key={film.id}
                    className="group transition-colors hover:bg-white/[0.03]"
                  >
                    <td className="py-3 pl-4 pr-3 font-mono tabular-nums">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#F5F3EF]">
                          {String(film.rank).padStart(2, '0')}
                        </span>
                        <span
                          className={`text-[11px] ${
                            delta.tone === 'up'
                              ? 'text-[#16A34A]'
                              : delta.tone === 'down'
                              ? 'text-[#E5484D]'
                              : 'text-[#98A2B3]/60'
                          }`}
                        >
                          {delta.label}
                        </span>
                      </div>
                    </td>
                    <td className="max-w-[300px] px-3 py-3">
                      <button
                        type="button"
                        onClick={() => onSelect(film)}
                        className="text-left focus-visible:outline-none"
                      >
                        <p className="truncate font-medium text-[#F5F3EF] group-hover:text-[#F59E0B] transition-colors">
                          {film.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-[#98A2B3]">
                          {film.genre} · {film.duration} · {film.publishedLabel}
                        </p>
                      </button>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#CBD5E1]">{film.channel}</td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-[#F5F3EF]">
                      {formatCompactNumber(film.views)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-[#F59E0B]">
                      {formatCompactNumber(film.popularityScore)}
                    </td>
                    <td className="px-3 py-3">
                      <Sparkline points={film.trendPoints} color="#F59E0B" width={72} height={20} />
                    </td>
                    <td className="py-3 pl-3 pr-4">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label={saved ? 'Bỏ lưu phim' : 'Lưu phim'}
                          onClick={() => onToggleSave(film.id)}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-white/[0.08] ${
                            saved ? 'text-[#F59E0B]' : 'text-[#98A2B3]'
                          }`}
                        >
                          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                        </button>
                        {isSafeHttpUrl(film.url) && (
                          <a
                            href={film.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Mở trên YouTube"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#98A2B3] transition-colors hover:bg-white/[0.08] hover:text-[#F5F3EF]"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
            compact ? 'xl:grid-cols-2' : 'lg:grid-cols-3'
          }`}
        >
          {(compact ? list.slice(0, 6) : list).map((film, idx) => {
            const art = film.thumbnailUrl ?? getYoutubeFallbackArt(idx);
            const delta = getRankDelta(film.rank, film.prevRank);
            const saved = savedIds.has(film.id);
            return (
              <article
                key={film.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C] transition-colors hover:border-white/[0.16]"
              >
                <button
                  type="button"
                  onClick={() => onSelect(film)}
                  className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#F59E0B]"
                >
                  <MediaThumb
                    src={art}
                    alt={film.title}
                    aspect="16:9"
                    fallbackTitle={film.title}
                    fallbackSubtitle={film.channel}
                    rank={film.rank}
                  >
                    <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="font-semibold text-[#F5F3EF]">
                        #{String(film.rank).padStart(2, '0')}
                        {delta.tone !== 'same' && (
                          <span
                            className={`ml-1.5 text-[11px] ${
                              delta.tone === 'up' ? 'text-[#4ADE80]' : 'text-[#F87171]'
                            }`}
                          >
                            {delta.label}
                          </span>
                        )}
                      </span>
                      <span className="text-[#F5F3EF]/90">{film.duration}</span>
                    </div>
                  </MediaThumb>
                </button>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelect(film)}
                      className="text-left focus-visible:outline-none"
                    >
                      <h3 className="line-clamp-2 font-display text-[15px] font-semibold leading-snug text-[#F5F3EF] transition-colors group-hover:text-[#F59E0B]">
                        {film.title}
                      </h3>
                    </button>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-[#98A2B3] tabular-nums">
                      <span className="truncate max-w-[140px]">{film.channel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{film.genre}</span>
                      <span aria-hidden="true">·</span>
                      <span>{film.aspectRatio}</span>
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                    <div className="text-xs font-mono tabular-nums text-[#CBD5E1]">
                      <span>{formatCompactNumber(film.views)}</span>
                      <span className="mx-1.5 text-[#98A2B3]/60">·</span>
                      <span className="text-[#98A2B3] font-body">{film.publishedLabel}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={saved ? 'Bỏ lưu phim' : 'Lưu phim'}
                        onClick={() => onToggleSave(film.id)}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-white/[0.06] ${
                          saved ? 'text-[#F59E0B]' : 'text-[#98A2B3]'
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {compact && onSeeAll && list.length > 6 && (
        <div className="flex justify-start">
          <button
            type="button"
            onClick={onSeeAll}
            className="min-h-[40px] text-sm font-medium text-[#F59E0B] transition-opacity hover:opacity-80"
          >
            Xem đầy đủ Top 10 YouTube AI →
          </button>
        </div>
      )}
    </section>
  );
}
