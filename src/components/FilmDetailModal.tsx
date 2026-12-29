import { useEffect } from 'react';
import { Bookmark, ExternalLink, X } from 'lucide-react';
import type { SelectedItem } from '../shared/types';
import {
  formatCompactNumber,
  getHeroArtwork,
  getHongguoFallbackArt,
  isSafeHttpUrl,
} from '../utils/format';
import { MediaThumb } from './MediaThumb';
import { Sparkline } from './Sparkline';

interface FilmDetailModalProps {
  selected: SelectedItem | null;
  savedIds: Set<string>;
  onToggleSave: (id: string) => void;
  onClose: () => void;
}

export function FilmDetailModal({
  selected,
  savedIds,
  onToggleSave,
  onClose,
}: FilmDetailModalProps) {
  useEffect(() => {
    if (!selected) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selected, onClose]);

  if (!selected) return null;

  const isYT = selected.kind === 'youtube';
  const id = selected.item.id;
  const saved = savedIds.has(id);
  const title = isYT ? selected.item.title : selected.item.titleVi;
  const subtitle = isYT ? selected.item.channel : selected.item.titleZh;
  const summary = selected.item.summary;
  const url = selected.item.url;
  const sources = selected.item.sources;
  const trendPoints = selected.item.trendPoints;
  const fallbackArt = isYT
    ? selected.item.thumbnailUrl ?? getHeroArtwork()
    : selected.item.posterUrl ?? getHongguoFallbackArt(selected.item.rank % 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-t-3xl border border-white/[0.12] bg-[#12151C] shadow-2xl sm:rounded-2xl max-h-[90vh] overflow-y-auto scrollbar-thin"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto my-2.5 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />

        <div className="relative">
          <MediaThumb
            src={fallbackArt}
            alt={title}
            aspect="16:9"
            fallbackTitle={title}
            fallbackSubtitle={subtitle}
            rank={selected.item.rank}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ chi tiết"
            className="absolute right-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0B0D11]/80 text-[#F5F3EF] transition-colors hover:bg-[#0B0D11]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <p className={`text-xs font-medium ${isYT ? 'text-[#F59E0B]' : 'text-[#E5484D]'}`}>
              {isYT ? 'YouTube AI · 16:9' : 'Hongguo (红果短剧) · 16:9'} · Hạng #
              {String(selected.item.rank).padStart(2, '0')}
            </p>
            <h3 className="mt-1 font-display text-xl font-bold leading-snug text-[#F5F3EF]">
              {title}
            </h3>
            <p className="mt-1 text-sm text-[#98A2B3]">{subtitle}</p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0B0D11]/60 py-3 text-center">
            <div className="px-2">
              <p className="text-[11px] text-[#98A2B3]">{isYT ? 'Lượt xem' : 'Độ hot'}</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#F5F3EF]">
                {isYT
                  ? formatCompactNumber(selected.item.views)
                  : formatCompactNumber(selected.item.heatIndex)}
              </p>
            </div>
            <div className="px-2">
              <p className="text-[11px] text-[#98A2B3]">{isYT ? 'Thời lượng' : 'Số tập'}</p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#F5F3EF]">
                {isYT ? selected.item.duration : `${selected.item.episodes} tập`}
              </p>
            </div>
            <div className="px-2">
              <p className="text-[11px] text-[#98A2B3]">Phát hành</p>
              <p className="mt-1 truncate font-mono text-xs font-semibold tabular-nums text-[#F5F3EF]">
                {isYT ? selected.item.publishedLabel : selected.item.releasedTimeLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between border-y border-white/[0.06] py-3">
            <div>
              <p className="text-xs font-medium text-[#CBD5E1]">Biểu đồ độ nổi gần đây</p>
              <p className="text-[11px] text-[#98A2B3]">Thể loại: {selected.item.genre}</p>
            </div>
            <Sparkline
              points={trendPoints}
              color={isYT ? '#F59E0B' : '#E5484D'}
              width={120}
              height={32}
            />
          </div>

          <p className="text-sm leading-relaxed text-[#CBD5E1]">{summary}</p>

          {sources.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#98A2B3]">Nguồn tham chiếu</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {sources.filter((s) => isSafeHttpUrl(s.url)).map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#98A2B3] underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#F5F3EF]"
                  >
                    <span className="truncate max-w-[220px]">{s.title}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
            {isSafeHttpUrl(url) && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#E5484D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#D93F44]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span>{isYT ? 'Mở trên YouTube' : 'Tìm & xem phim'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => onToggleSave(id)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/[0.14] px-4 py-2.5 text-sm font-medium text-[#F5F3EF] transition-colors hover:bg-white/[0.06]"
            >
              <Bookmark className={`h-4 w-4 ${saved ? 'fill-current text-[#F59E0B]' : ''}`} />
              <span>{saved ? 'Đã lưu' : 'Lưu theo dõi'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
