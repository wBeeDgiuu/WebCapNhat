export const VIETNAM_TZ = 'Asia/Ho_Chi_Minh';

export function getDateKeyInVietnam(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VIETNAM_TZ, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date);
}

export function formatVietnam(iso: string): string {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat('vi-VN', {
    timeZone: VIETNAM_TZ, hour: '2-digit', minute: '2-digit', hour12: false,
  }).format(date);
  return getDateKeyInVietnam(date) === getDateKeyInVietnam()
    ? `Hôm nay ${time}`
    : new Intl.DateTimeFormat('vi-VN', { timeZone: VIETNAM_TZ }).format(date);
}

export function cleanText(raw: unknown, fallback = ''): string {
  return typeof raw === 'string' && raw.trim() ? raw.replace(/\s+/g, ' ').trim() : fallback;
}

/** Lưu lịch sử số liệu thật qua các lần đồng bộ để vẽ biểu đồ. */
export function appendTrend(previous: number[] | undefined, value: number): number[] {
  return [...(previous ?? []), value].slice(-8);
}
