import { RefreshCw, LayoutGrid, Youtube, Flame } from 'lucide-react';
import type { ActiveTab } from '../shared/types';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onSync: () => void;
  isSyncing: boolean;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string; mobileLabel: string }> = [
  { id: 'overview', label: 'Tổng quan', mobileLabel: 'Tổng quan' },
  { id: 'youtube', label: 'YouTube AI', mobileLabel: 'YouTube AI' },
  { id: 'hongguo', label: 'Hongguo', mobileLabel: 'Hongguo' },
];

export function Header({ activeTab, onSelectTab, onSync, isSyncing }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0D11]/90 backdrop-blur-md">
      <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:h-16 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          className="whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-[#F5F3EF] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5484D]"
        >
          CinePulse
        </button>

        <nav
          aria-label="Điều hướng chính"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative whitespace-nowrap shrink-0 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E5484D] ${
                  active ? 'text-[#F5F3EF]' : 'text-[#98A2B3] hover:text-[#F5F3EF]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#E5484D] lg:-bottom-[22px]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onSync}
          disabled={isSyncing}
          className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#E5484D] px-4 py-2 text-xs font-semibold text-white transition-all hover:bg-[#D93F44] active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5484D]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isSyncing ? 'Đang cập nhật' : 'Cập nhật ngay'}</span>
        </button>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeTab,
  onSelectTab,
}: {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}) {
  const icons: Record<ActiveTab, typeof LayoutGrid> = {
    overview: LayoutGrid,
    youtube: Youtube,
    hongguo: Flame,
  };

  return (
    <nav
      aria-label="Điều hướng di động"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#0B0D11]/95 backdrop-blur-md md:hidden pb-safe"
    >
      <div className="grid h-16 grid-cols-3 items-center">
        {NAV_ITEMS.map((item) => {
          const Icon = icons[item.id];
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#E5484D] ${
                active ? 'text-[#E5484D]' : 'text-[#98A2B3] hover:text-[#F5F3EF]'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="whitespace-nowrap text-[11px] font-medium leading-none">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
