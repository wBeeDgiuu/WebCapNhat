import { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, LayoutGrid, List, Search } from 'lucide-react';
import type { HongguoDrama } from '../shared/types';
import {
  formatCompactNumber,
  getHongguoFallbackArt,
  getRankDelta,
  isSafeHttpUrl,
} from '../utils/format';
import { MediaThumb } from './MediaThumb';
import { Sparkline } from './Sparkline';

interface HongguoSectionProps {
  allToday: HongguoDrama[];
  popularNewToday: HongguoDrama[];
  popularToday: HongguoDrama[];
  popularMonth: HongguoDrama[];
  isLoading: boolean;
  compact?: boolean;
  savedIds: Set<string>;
  onToggleSave: (id: string) => void;
  onSelect: (drama: HongguoDrama) => void;
  onSeeAll?: () => void;
}

type HongguoFilter = 'popular_new_today' | 'all_today' | 'popular_today' | 'popular_month';
type HongguoSort = 'hybrid' | 'heat' | 'recent';

function normalizeGenre(genre: string): string {
  const clean = genre.trim();
  return clean || 'Khác';
}

export function HongguoSection({
  allToday,
  popularNewToday,
  popularToday,
  popularMonth,
  isLoading,
  compact = false,
  savedIds,
  onToggleSave,
  onSelect,
  onSeeAll,
}: HongguoSectionProps) {
  // Step 1: pick genre (or view all grouped by genre)
  const [selectedGenre, setSelectedGenre] = useState<string>('ALL');
  // Step 2: pick timeframe & sort order (popularity vs newest today)
  const [filter, setFilter] = useState<HongguoFilter>('popular_new_today');
  const [sortBy, setSortBy] = useState<HongguoSort>('hybrid');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [query, setQuery] = useState('');

  const datasetForTimeframe = useMemo(() => {
    if (filter === 'popular_new_today') return popularNewToday;
    if (filter === 'all_today') return allToday;
    if (filter === 'popular_today') return popularToday;
    return popularMonth;
  }, [allToday, popularNewToday, popularToday, popularMonth, filter]);

  const genres = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of datasetForTimeframe) {
      const g = normalizeGenre(d.genre);
      counts.set(g, (counts.get(g) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'));
  }, [datasetForTimeframe]);

  // Reset genre selection cleanly if timeframe change empties current genre
  const activeGenre =
    selectedGenre === 'ALL' || genres.some(([g]) => g === selectedGenre) ? selectedGenre : 'ALL';

  const groupedByGenre = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const filtered = datasetForTimeframe.filter((d) => {
      if (activeGenre !== 'ALL' && normalizeGenre(d.genre) !== activeGenre) return false;
      if (!trimmed) return true;
      return (
        d.titleVi.toLowerCase().includes(trimmed) ||
        d.titleZh.toLowerCase().includes(trimmed) ||
        d.genre.toLowerCase().includes(trimmed)
      );
    });

    const sortItems = (arr: HongguoDrama[]): HongguoDrama[] =>
      [...arr]
        .sort((a, b) => {
          if (sortBy === 'recent') {
            return new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime();
          }
          if (sortBy === 'heat') {
            return b.heatIndex - a.heatIndex;
          }
          // hybrid: daily popularity + most recent release time today
          if (b.heatIndex !== a.heatIndex) return b.heatIndex - a.heatIndex;
          return new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime();
        })
        .map((d, idx) => ({ ...d, rank: idx + 1 }));

    const groups = new Map<string, HongguoDrama[]>();
    for (const item of filtered) {
      const g = normalizeGenre(item.genre);
      const list = groups.get(g) ?? [];
      list.push(item);
      groups.set(g, list);
    }

    return Array.from(groups.entries())
      .map(([genre, list]) => ({
        genre,
        items: sortItems(list),
      }))
      .sort((a, b) => b.items.length - a.items.length || a.genre.localeCompare(b.genre, 'vi'));
  }, [datasetForTimeframe, activeGenre, query, sortBy]);

  const totalCount = groupedByGenre.reduce((sum, g) => sum + g.items.length, 0);

  const timeframeTabs: Array<{ id: HongguoFilter; label: string; count: number }> = [
    { id: 'popular_new_today', label: 'Nổi mới hôm nay', count: popularNewToday.length },
    { id: 'all_today', label: 'Tất cả mới ra', count: allToday.length },
    { id: 'popular_today', label: 'Nổi trong ngày', count: popularToday.length },
    { id: 'popular_month', label: 'Nổi trong tháng', count: popularMonth.length },
  ];

  const sortOptions: Array<{ id: HongguoSort; label: string }> = [
    { id: 'hybrid', label: 'Độ nổi + mới nhất' },
    { id: 'heat', label: 'Độ nổi trong ngày' },
    { id: 'recent', label: 'Mới nhất trong ngày' },
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E5484D]">
            Hongguo (红果短剧) · Khung hình ngang 16:9
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F5F3EF]">
            Phim Hongguo chia theo thể loại
          </h2>
          <p className="mt-1 text-sm text-[#98A2B3]">
            Chọn thể loại trước, sau đó xem theo độ nổi hoặc thời gian mới ra trong ngày (lấy toàn bộ phim trong ngày).
          </p>
        </div>

        <div className="flex max-w-full overflow-x-auto rounded-lg border border-white/[0.08] bg-[#12151C] p-1 scrollbar-thin">
          {timeframeTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-md px-3 text-xs font-semibold tabular-nums transition-colors ${
                  active
                    ? 'bg-[#E5484D] text-white'
                    : 'text-[#98A2B3] hover:text-[#F5F3EF]'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 1: Genre selector */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-[#98A2B3]">Bước 1 · Chọn thể loại phim</p>
        <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          <button
            type="button"
            onClick={() => setSelectedGenre('ALL')}
            className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3.5 text-xs font-semibold tabular-nums transition-colors ${
              activeGenre === 'ALL'
                ? 'border-[#F5F3EF] bg-[#F5F3EF] text-[#0B0D11]'
                : 'border-white/[0.1] bg-[#12151C] text-[#CBD5E1] hover:border-white/[0.2]'
            }`}
          >
            Tất cả thể loại ({datasetForTimeframe.length})
          </button>
          {genres.map(([genre, count]) => {
            const active = activeGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg border px-3.5 text-xs font-semibold tabular-nums transition-colors ${
                  active
                    ? 'border-[#E5484D] bg-[#E5484D] text-white'
                    : 'border-white/[0.1] bg-[#12151C] text-[#CBD5E1] hover:border-white/[0.2]'
                }`}
              >
                {genre} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Sort by popularity vs newest today + search + view switcher */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#98A2B3]">Bước 2 · Xem theo:</span>
          <div className="inline-flex flex-wrap rounded-lg border border-white/[0.08] bg-[#12151C] p-1">
            {sortOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`min-h-[36px] whitespace-nowrap rounded-md px-3 text-xs font-semibold transition-colors ${
                  sortBy === opt.id
                    ? 'bg-white/[0.14] text-[#F5F3EF]'
                    : 'text-[#98A2B3] hover:text-[#F5F3EF]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên Việt, tên Trung..."
              className="h-10 w-full rounded-lg border border-white/[0.1] bg-[#12151C] pl-10 pr-3 text-sm text-[#F5F3EF] placeholder:text-[#98A2B3]/70 focus:border-[#E5484D] focus:outline-none"
            />
          </div>

          <div className="inline-flex rounded-lg border border-white/[0.08] bg-[#12151C] p-1">
            <button
              type="button"
              aria-label="Xem dạng lưới 16:9"
              onClick={() => setViewMode('cards')}
              className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md transition-colors ${
                viewMode === 'cards'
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
        </div>
      </div>

      {isLoading && totalCount === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C]"
            >
              <div className="aspect-video w-full animate-pulse bg-white/[0.05]" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-white/[0.06]" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
              </div>
            </div>
          ))}
        </div>
      ) : groupedByGenre.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#12151C] p-8 text-center">
          <p className="text-sm font-medium text-[#F5F3EF]">
            {query
              ? 'Không có phim Hongguo 16:9 nào khớp với từ khóa.'
              : 'Chưa có phim Hongguo 16:9 trong thể loại và kỳ xem này.'}
          </p>
          <p className="mt-1 text-xs text-[#98A2B3]">
            Hãy thử chuyển sang “Tất cả mới ra” hoặc nhấn “Cập nhật ngay” để tải dữ liệu mới nhất.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedByGenre.map((group, groupIndex) => (
            <div key={group.genre} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.08] pb-2.5">
                <h3 className="font-display text-lg font-semibold text-[#F5F3EF]">
                  {group.genre}
                </h3>
                <p className="text-xs text-[#98A2B3] tabular-nums">
                  {group.items.length} phim · 16:9 ·{' '}
                  {sortBy === 'recent'
                    ? 'Mới nhất trong ngày'
                    : sortBy === 'heat'
                    ? 'Độ nổi giảm dần'
                    : 'Độ nổi & mới nhất'}
                </p>
              </div>

              {viewMode === 'cards' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((drama, idx) => {
                    const art = drama.posterUrl ?? getHongguoFallbackArt(groupIndex + idx);
                    const delta = getRankDelta(drama.rank, drama.prevRank);
                    const saved = savedIds.has(drama.id);
                    return (
                      <article
                        key={drama.id}
                        className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C] transition-colors hover:border-white/[0.18]"
                      >
                        <button
                          type="button"
                          onClick={() => onSelect(drama)}
                          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E5484D]"
                        >
                          <MediaThumb
                            src={art}
                            alt={drama.titleVi}
                            aspect="16:9"
                            fallbackTitle={drama.titleVi}
                            fallbackSubtitle={drama.titleZh}
                            rank={drama.rank}
                          >
                            <div className="absolute inset-x-3 bottom-2.5 flex items-center justify-between text-xs font-mono tabular-nums">
                              <span className="font-semibold text-[#F5F3EF]">
                                #{String(drama.rank).padStart(2, '0')}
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
                              <span className="text-[#F5F3EF]/90">16:9 · {drama.episodes} tập</span>
                            </div>
                          </MediaThumb>
                        </button>

                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelect(drama)}
                              className="text-left focus-visible:outline-none"
                            >
                              <h4 className="line-clamp-2 font-display text-[15px] font-semibold leading-snug text-[#F5F3EF] transition-colors group-hover:text-[#E5484D]">
                                {drama.titleVi}
                              </h4>
                            </button>
                            <p className="mt-1 truncate text-xs text-[#98A2B3]">
                              {drama.titleZh} · {drama.statusLabel}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                            <div className="text-xs font-mono tabular-nums">
                              <span className="font-semibold text-[#E5484D]">
                                {formatCompactNumber(drama.heatIndex)}
                              </span>
                              <span className="mx-1.5 text-[#98A2B3]/60">·</span>
                              <span className="font-body text-[#98A2B3]">
                                {drama.releasedTimeLabel}
                              </span>
                            </div>
                            <button
                              type="button"
                              aria-label={saved ? 'Bỏ lưu phim' : 'Lưu phim'}
                              onClick={() => onToggleSave(drama.id)}
                              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-white/[0.06] ${
                                saved ? 'text-[#E5484D]' : 'text-[#98A2B3]'
                              }`}
                            >
                              <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#12151C] scrollbar-thin">
                  <table className="w-full min-w-[660px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-xs font-medium text-[#98A2B3]">
                        <th className="py-3 pl-4 pr-3">Hạng</th>
                        <th className="px-3 py-3">Tên phim 16:9 (Việt / Gốc)</th>
                        <th className="px-3 py-3 text-right">Số tập</th>
                        <th className="px-3 py-3 text-right">Độ hot</th>
                        <th className="px-3 py-3">Phát hành</th>
                        <th className="px-3 py-3">Xu hướng</th>
                        <th className="py-3 pl-3 pr-4 text-right">Lưu / Mở</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {group.items.map((drama) => {
                        const delta = getRankDelta(drama.rank, drama.prevRank);
                        const saved = savedIds.has(drama.id);
                        return (
                          <tr key={drama.id} className="group transition-colors hover:bg-white/[0.03]">
                            <td className="py-3 pl-4 pr-3 font-mono tabular-nums">
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-semibold text-[#F5F3EF]">
                                  {String(drama.rank).padStart(2, '0')}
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
                                onClick={() => onSelect(drama)}
                                className="block w-full text-left focus-visible:outline-none"
                              >
                                <p className="truncate font-medium text-[#F5F3EF] transition-colors group-hover:text-[#E5484D]">
                                  {drama.titleVi}
                                </p>
                                <p className="mt-0.5 truncate text-xs text-[#98A2B3]">
                                  {drama.titleZh} · {drama.statusLabel}
                                </p>
                              </button>
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-xs tabular-nums text-[#CBD5E1]">
                              {drama.episodes}
                            </td>
                            <td className="px-3 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#E5484D]">
                              {formatCompactNumber(drama.heatIndex)}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap font-mono text-xs tabular-nums text-[#98A2B3]">
                              {drama.releasedTimeLabel}
                            </td>
                            <td className="px-3 py-3">
                              <Sparkline points={drama.trendPoints} color="#E5484D" width={68} height={20} />
                            </td>
                            <td className="py-3 pl-3 pr-4">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  aria-label={saved ? 'Bỏ lưu phim' : 'Lưu phim'}
                                  onClick={() => onToggleSave(drama.id)}
                                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-white/[0.08] ${
                                    saved ? 'text-[#E5484D]' : 'text-[#98A2B3]'
                                  }`}
                                >
                                  <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                                </button>
                                {isSafeHttpUrl(drama.url) && (
                                  <a
                                    href={drama.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label="Mở nguồn phim"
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
              )}
            </div>
          ))}
        </div>
      )}

      {compact && onSeeAll && (
        <div className="flex items-center justify-between pt-1">
          <p className="text-xs text-[#98A2B3] tabular-nums">
            Đang hiển thị {totalCount} phim 16:9 thuộc {groupedByGenre.length} thể loại.
          </p>
          <button
            type="button"
            onClick={onSeeAll}
            className="min-h-[40px] whitespace-nowrap text-sm font-medium text-[#E5484D] transition-opacity hover:opacity-80"
          >
            Mở trang Hongguo →
          </button>
        </div>
      )}
    </section>
  );
}
