import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBannerProps {
  message: string;
  onRetry: () => void;
  isSyncing: boolean;
}

export function ErrorBanner({ message, onRetry, isSyncing }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-xl border border-[#E5484D]/30 bg-[#E5484D]/[0.08] p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E5484D]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#F5F3EF]">Chưa thể đồng bộ dữ liệu mới nhất</p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#CBD5E1]">{message}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={isSyncing}
        className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 self-start whitespace-nowrap rounded-lg border border-white/[0.15] bg-white/[0.06] px-4 py-2 text-xs font-semibold text-[#F5F3EF] transition-colors hover:bg-white/[0.12] disabled:opacity-60 sm:self-center"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>Thử lại</span>
      </button>
    </div>
  );
}
