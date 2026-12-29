import heroArt from '../assets/images/hero_ai_cinema_spotlight_1798502660983.jpg';
import rainArt from '../assets/images/yt_ai_rain_alley_1798502662504.jpg';
import desertArt from '../assets/images/yt_ai_desert_monolith_1798502661849.jpg';
import oceanArt from '../assets/images/yt_ai_ocean_abyss_1798502663395.jpg';

const YOUTUBE_ARTWORKS = [heroArt, rainArt, desertArt, oceanArt];
const HONGGUO_ARTWORKS = [rainArt, desertArt, oceanArt, heroArt];

export function getHeroArtwork(): string {
  return YOUTUBE_ARTWORKS[0];
}

export function getYoutubeFallbackArt(index: number): string | null {
  return index < YOUTUBE_ARTWORKS.length ? YOUTUBE_ARTWORKS[index] : null;
}

export function getHongguoFallbackArt(index: number): string | null {
  return index < HONGGUO_ARTWORKS.length ? HONGGUO_ARTWORKS[index] : null;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return 'Đang cập nhật';
  if (value >= 100_000_000) return `${(value / 100_000_000).toFixed(1).replace('.', ',')} Ức`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace('.', ',')} Tr`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace('.', ',')} N`;
  return value.toLocaleString('vi-VN');
}

export function formatClockTime(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getRankDelta(rank: number, prevRank: number): { label: string; tone: 'up' | 'down' | 'same' } {
  const diff = prevRank - rank;
  if (diff > 0) return { label: `▲${diff}`, tone: 'up' };
  if (diff < 0) return { label: `▼${Math.abs(diff)}`, tone: 'down' };
  return { label: '—', tone: 'same' };
}

export function getEditorialGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 33 + seed.charCodeAt(i)) >>> 0;
  }
  const palettes = [
    'from-[#23191D] via-[#171820] to-[#0E1117]',
    'from-[#1E242E] via-[#141922] to-[#0C0F14]',
    'from-[#2A2018] via-[#191614] to-[#0D0E12]',
    'from-[#1B2229] via-[#13181E] to-[#0B0D11]',
    'from-[#271C1F] via-[#16151B] to-[#0C0D12]',
  ];
  return palettes[hash % palettes.length];
}
