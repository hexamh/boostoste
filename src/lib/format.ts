import type { Settings } from '../types';

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return n.toLocaleString('en-US');
}

export function relativeTime(input: string | Date | null | undefined): string {
  if (!input) return 'just now';
  const then = new Date(input).getTime();
  if (!Number.isFinite(then)) return 'just now';
  const diff = Math.max(0, Date.now() - then);
  const sec = Math.floor(diff / 1000);
  if (sec < 45) return 'just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(then).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function humanDuration(seconds: number): string {
  if (seconds >= 86400 && seconds % 86400 === 0) return `${seconds / 86400} day${seconds / 86400 > 1 ? 's' : ''}`;
  if (seconds >= 3600) return `${Math.round(seconds / 3600)} hour${Math.round(seconds / 3600) > 1 ? 's' : ''}`;
  if (seconds >= 60) return `${Math.round(seconds / 60)} min`;
  return `${seconds}s`;
}

export function durationShort(seconds: number): string {
  if (seconds >= 86400) return `${Math.round(seconds / 86400)}d`;
  if (seconds >= 3600) return `${Math.round(seconds / 3600)}h`;
  if (seconds >= 60) return `${Math.round(seconds / 60)}m`;
  return `${seconds}s`;
}

export function initials(title: string): string {
  const parts = String(title || '?').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const AVATAR_GRADIENTS = [
  ['#2dd4bf', '#0ea5e9'],
  ['#818cf8', '#c084fc'],
  ['#f472b6', '#fb7185'],
  ['#fbbf24', '#fb923c'],
  ['#34d399', '#22c55e'],
  ['#60a5fa', '#6366f1'],
  ['#a78bfa', '#f472b6'],
  ['#2dd4bf', '#34d399'],
];

export function avatarGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  const pair = AVATAR_GRADIENTS[hash % AVATAR_GRADIENTS.length];
  return `linear-gradient(135deg, ${pair[0]}, ${pair[1]})`;
}

export function protectionScore(settings: Settings, blacklistCount: number): { score: number; label: string; tone: 'great' | 'good' | 'mid' | 'low' } {
  let score = 8;
  if (settings.antiSpam) score += 18;
  if (settings.blockLinks) score += 14;
  if (settings.captchaEnabled) score += 16;
  if (settings.blockForwards) score += 6;
  if (settings.blockStickers) score += 3;
  if (settings.blockGifs) score += 3;
  if (settings.blockDocuments) score += 3;
  if (blacklistCount > 0) score += 10;
  if (settings.warnLimit <= 3) score += 6;
  if (settings.welcomeEnabled && settings.welcomeText.trim()) score += 6;
  if (settings.rulesText.trim()) score += 4;
  if (settings.logChannelId) score += 3;
  score = Math.min(100, score);
  if (score >= 85) return { score, label: 'Fortress', tone: 'great' };
  if (score >= 65) return { score, label: 'Well guarded', tone: 'good' };
  if (score >= 45) return { score, label: 'Warming up', tone: 'mid' };
  return { score, label: 'Needs attention', tone: 'low' };
}

export const ACTION_LABELS: Record<string, string> = {
  delete: 'Delete',
  warn: 'Warn',
  mute: 'Mute',
  kick: 'Kick',
  ban: 'Ban',
};
