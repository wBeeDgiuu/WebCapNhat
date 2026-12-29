import { useCallback, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { ActiveTab, FeedSnapshot, SelectedItem } from './shared/types';
import { Header, MobileBottomNav } from './components/Header';
import { HeroSpotlight } from './components/HeroSpotlight';
import { YouTubeSection } from './components/YouTubeSection';
import { HongguoSection } from './components/HongguoSection';
import { FilmDetailModal } from './components/FilmDetailModal';
import { ErrorBanner } from './components/ErrorBanner';
import { isSafeHttpUrl } from './utils/format';

const POLL_MS = 5 * 60 * 1000;
const FEED_URL = `${import.meta.env.BASE_URL}data/feed.json`;
const SYNC_URL = import.meta.env.VITE_SYNC_URL as string | undefined; // địa chỉ Cloudflare Worker

async function loadFeed(): Promise<FeedSnapshot> {
  // ?t= để tránh trình duyệt/CDN trả bản cũ
  const res = await fetch(`${FEED_URL}?t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) {
    throw new Error('Chưa có file data/feed.json. Hãy chạy “npm run sync” hoặc workflow trên GitHub.');
  }
  return (await res.json()) as FeedSnapshot;
}
const SAVED_STORAGE_KEY = 'cinepulse_saved_ids_v1';

function readSavedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? new Set(parsed.filter((item): item is string => typeof item === 'string'))
      : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [snapshot, setSnapshot] = useState<FeedSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false); // đang tải lại dữ liệu
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => readSavedIds());

  const fetchFeed = useCallback(async () => {
    setSyncing(true);
    try {
      setSnapshot(await loadFeed());
      setFetchError(null);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Không tải được dữ liệu.');
    } finally {
      setSyncing(false);
      setLoading(false);
    }
  }, []);

  // Gọi Worker để GitHub chạy đồng bộ, rồi chờ đến khi feed.json mới xuất hiện
  const triggerSync = useCallback(async () => {
    if (!SYNC_URL) return fetchFeed();
    setSyncing(true);
    setFetchError(null);
    try {
      const before = (await loadFeed().catch(() => null))?.serverTime;
      const res = await fetch(SYNC_URL, { method: 'POST' });
      // 202: đã bắt đầu, 409: đang có lượt chạy sẵn -> đều chờ kết quả
      if (res.status !== 202 && res.status !== 409) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `Không kích hoạt được cập nhật (mã ${res.status}).`);
      }
      for (let i = 0; i < 60; i++) {
        await new Promise((resolve) => window.setTimeout(resolve, 5000));
        const next = await loadFeed().catch(() => null);
        if (next && next.serverTime !== before) {
          setSnapshot(next);
          return;
        }
      }
      throw new Error('Chờ quá 5 phút chưa có dữ liệu mới. Hãy xem tab Actions trên GitHub.');
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Không cập nhật được.');
    } finally {
      setSyncing(false);
    }
  }, [fetchFeed]);

  useEffect(() => {
    void fetchFeed();
    const timer = window.setInterval(() => void fetchFeed(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [fetchFeed]);

  const handleToggleSave = useCallback((id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleSelectTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeError = fetchError ?? snapshot?.syncError ?? null;
  const isBusyLoading = loading;

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F5F3EF]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onSync={() => void triggerSync()}
        isSyncing={syncing}
      />

      <main className="mx-auto max-w-7xl space-y-10 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-14 lg:pt-8">
        {activeError && (
          <ErrorBanner
            message={activeError}
            onRetry={() => void triggerSync()}
            isSyncing={syncing}
          />
        )}

        {activeTab === 'overview' && (
          <>
            <HeroSpotlight
              snapshot={snapshot}
              onInspectYouTube={(film) => setSelected({ kind: 'youtube', item: film })}
              onNavigateTab={handleSelectTab}
            />

            <HongguoSection
              allToday={snapshot?.hongguoAllToday ?? []}
              popularNewToday={snapshot?.hongguoPopularNewToday ?? []}
              popularToday={snapshot?.hongguoPopularToday ?? []}
              popularMonth={snapshot?.hongguoPopularMonth ?? []}
              isLoading={isBusyLoading}
              compact
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              onSelect={(drama) => setSelected({ kind: 'hongguo', item: drama })}
              onSeeAll={() => handleSelectTab('hongguo')}
            />

            <div className="border-t border-white/[0.08] pt-10">
              <YouTubeSection
                daily={snapshot?.youtubeDaily ?? []}
                monthly={snapshot?.youtubeMonthly ?? []}
                isLoading={isBusyLoading}
                compact
                savedIds={savedIds}
                onToggleSave={handleToggleSave}
                onSelect={(film) => setSelected({ kind: 'youtube', item: film })}
                onSeeAll={() => handleSelectTab('youtube')}
              />
            </div>
          </>
        )}

        {activeTab === 'youtube' && (
          <YouTubeSection
            daily={snapshot?.youtubeDaily ?? []}
            monthly={snapshot?.youtubeMonthly ?? []}
            isLoading={isBusyLoading}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onSelect={(film) => setSelected({ kind: 'youtube', item: film })}
          />
        )}

        {activeTab === 'hongguo' && (
          <HongguoSection
            allToday={snapshot?.hongguoAllToday ?? []}
            popularNewToday={snapshot?.hongguoPopularNewToday ?? []}
            popularToday={snapshot?.hongguoPopularToday ?? []}
            popularMonth={snapshot?.hongguoPopularMonth ?? []}
            isLoading={isBusyLoading}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onSelect={(drama) => setSelected({ kind: 'hongguo', item: drama })}
          />
        )}

        <footer className="space-y-4 border-t border-white/[0.08] pt-8 text-xs text-[#98A2B3]">
          {snapshot && snapshot.groundedSources.length > 0 && (
            <div className="space-y-2">
              <p className="font-medium text-[#CBD5E1]">Nguồn web tham chiếu gần nhất</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {snapshot.groundedSources
                  .filter((s) => isSafeHttpUrl(s.url))
                  .slice(0, 8)
                  .map((source) => (
                    <a
                      key={source.url}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline decoration-white/15 underline-offset-4 transition-colors hover:text-[#F5F3EF]"
                    >
                      <span className="max-w-[200px] truncate">{source.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  ))}
              </div>
            </div>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} CinePulse · Phim AI &amp; Hongguo 16:9 theo từng thể loại.</p>
            <p className="tabular-nums">
              Đã lưu theo dõi: {savedIds.size} phim
            </p>
          </div>
        </footer>
      </main>

      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      <FilmDetailModal
        selected={selected}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
