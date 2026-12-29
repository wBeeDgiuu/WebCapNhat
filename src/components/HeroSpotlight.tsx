import { ArrowUpRight, Play } from 'lucide-react';
import type { FeedSnapshot, YouTubeFilm } from '../shared/types';
import {
  formatClockTime,
  formatCompactNumber,
  formatShortDate,
  getHeroArtwork,
} from '../utils/format';

interface HeroSpotlightProps {
  snapshot: FeedSnapshot | null;
  onInspectYouTube: (film: YouTubeFilm) => void;
  onNavigateTab: (tab: 'youtube' | 'hongguo') => void;
}

export function HeroSpotlight({
  snapshot,
  onInspectYouTube,
  onNavigateTab,
}: HeroSpotlightProps) {
  const featured = snapshot?.youtubeDaily[0] ?? snapshot?.youtubeMonthly[0] ?? null;
  const heroArt = getHeroArtwork();

  return (
    <section className="space-y-6">
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between lg:col-span-5">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#98A2B3]">
              Bảng theo dõi · Ngày {snapshot ? formatShortDate(snapshot.todayDateKey) : '—'}
            </p>
            <h1 className="text-balance font-display text-[clamp(1.9rem,3.4vw,3rem)] font-bold leading-[1.12] tracking-tight text-[#F5F3EF]">
              Phim AI &amp; Hongguo 16:9 cập nhật mỗi ngày
            </h1>
            <p className="max-w-xl text-[15px] leading-relaxed text-[#98A2B3]">
              Theo dõi tối đa 25 phim AI định dạng ngang 16:9 nổi nhất trên YouTube cùng toàn bộ phim
              Hongguo 16:9 trong ngày, chia rõ theo từng thể loại rồi xếp theo độ nổi hoặc mới nhất.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {featured ? (
              <button
                type="button"
                onClick={() => onInspectYouTube(featured)}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#F5F3EF] px-5 py-2.5 text-sm font-semibold text-[#0B0D11] transition-transform hover:opacity-95 active:scale-[0.98]"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>Xem phim #1 hôm nay</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigateTab('youtube')}
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg bg-[#F5F3EF] px-5 py-2.5 text-sm font-semibold text-[#0B0D11] transition-transform hover:opacity-95 active:scale-[0.98]"
              >
                <span>Khám phá YouTube AI</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('hongguo')}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-lg border border-white/[0.14] px-4 py-2.5 text-sm font-medium text-[#F5F3EF] transition-colors hover:bg-white/[0.06]"
            >
              <span>Xem Hongguo theo thể loại</span>
              <ArrowUpRight className="h-4 w-4 text-[#98A2B3]" aria-hidden="true" />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (featured ? onInspectYouTube(featured) : onNavigateTab('youtube'))}
          className="group relative aspect-video w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C] text-left lg:col-span-7 lg:aspect-auto lg:min-h-[290px]"
        >
          <img
            src={heroArt}
            alt={featured ? featured.title : 'Khung hình phim AI 16:9 nổi bật'}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0D11]/95 via-[#0B0D11]/35 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
            {featured ? (
              <>
                <p className="text-xs font-medium text-[#F59E0B]">
                  Top 1 YouTube AI · 16:9 · {featured.publishedLabel}
                </p>
                <h2 className="mt-1.5 line-clamp-2 font-display text-xl font-semibold leading-snug text-[#F5F3EF] sm:text-2xl">
                  {featured.title}
                </h2>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-[#CBD5E1] tabular-nums">
                  <span>{featured.channel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatCompactNumber(featured.views)} lượt xem</span>
                  <span aria-hidden="true">·</span>
                  <span>{featured.duration}</span>
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-[#F59E0B]">Chưa có dữ liệu</p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[#F5F3EF]">
                  Top phim AI 16:9 trên YouTube hôm nay
                </h2>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  Dữ liệu được đồng bộ định kỳ từ YouTube và Hongguo.
                </p>
              </>
            )}
          </div>
        </button>
      </div>

      <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.08] overflow-hidden rounded-xl border border-white/[0.08] bg-[#12151C] lg:grid-cols-4 lg:divide-y-0">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#98A2B3]">YouTube AI 16:9 hôm nay</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F5F3EF]">
            {snapshot ? `${snapshot.counts.youtubeDaily}/25` : '—'}
          </p>
          <p className="mt-1 text-xs text-[#98A2B3]">Xếp theo độ nổi tiếng</p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#98A2B3]">Hongguo mới ra hôm nay</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F5F3EF]">
            {snapshot ? snapshot.counts.hongguoAllToday : '—'}
          </p>
          <p className="mt-1 text-xs text-[#98A2B3]">Lấy toàn bộ phim trong ngày</p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#98A2B3]">Nổi mới chỉ trong ngày</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#E5484D]">
            {snapshot ? snapshot.counts.hongguoPopularNewToday : '—'}
          </p>
          <p className="mt-1 text-xs text-[#98A2B3]">Kết hợp độ hot và mới nhất</p>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#98A2B3]">Lần đồng bộ gần nhất</p>
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F5F3EF]">
            {formatClockTime(snapshot?.lastSyncedAt ?? null)}
          </p>
          <p className="mt-1 truncate text-xs text-[#98A2B3]">
            Tự động 6 giờ/lần
          </p>
        </div>
      </div>
    </section>
  );
}
