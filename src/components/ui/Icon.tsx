import type { CSSProperties, ReactNode } from 'react';

const P = (d: string) => <path d={d} />;

const ICONS: Record<string, ReactNode> = {
  shield: P('M12 3 4.5 6v5.4c0 4.6 3.1 8.2 7.5 9.6 4.4-1.4 7.5-5 7.5-9.6V6L12 3Z'),
  shieldCheck: <><path d="M12 3 4.5 6v5.4c0 4.6 3.1 8.2 7.5 9.6 4.4-1.4 7.5-5 7.5-9.6V6L12 3Z" /><path d="m9 12 2.1 2.1L15.2 10" /></>,
  home: <><path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9.5V20h13V9.5" /><path d="M9.5 20v-5.5h5V20" /></>,
  sliders: <><path d="M4 6h10" /><path d="M18 6h2" /><circle cx="16" cy="6" r="2" /><path d="M4 12h2" /><path d="M10 12h10" /><circle cx="8" cy="12" r="2" /><path d="M4 18h10" /><path d="M18 18h2" /><circle cx="16" cy="18" r="2" /></>,
  message: P('M20 11.5a8 8 0 0 1-8.5 8 9 9 0 0 1-3.4-.6L4 20l1.2-3.7A7.7 7.7 0 0 1 4 11.5a8 8 0 0 1 8-8 8 8 0 0 1 8 8Z'),
  activity: P('M3 12h4l2.5-7 5 14 2.5-7h4'),
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0" /><path d="M16 5.3a3.2 3.2 0 0 1 0 5.4" /><path d="M17.5 14.2A6.2 6.2 0 0 1 21.2 20" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  link: <><path d="M10 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7" /><path d="M14 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.7-1.7" /></>,
  ghost: <><path d="M5 20V10a7 7 0 0 1 14 0v10l-2.3-1.5L14.4 20 12 18.5 9.6 20l-2.3-1.5L5 20Z" /><circle cx="9.5" cy="10.5" r="0.8" fill="currentColor" /><circle cx="14.5" cy="10.5" r="0.8" fill="currentColor" /></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.5" /><path d="m5 17 4.5-4.5 3.5 3.5 2.5-2.5 3.5 3.5" /></>,
  film: <><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><path d="M8 4.5v15" /><path d="M16 4.5v15" /><path d="M3.5 9.5H8" /><path d="M3.5 14.5H8" /><path d="M16 9.5h4.5" /><path d="M16 14.5h4.5" /></>,
  file: <><path d="M6 3.5h8l4 4v13H6v-17Z" /><path d="M14 3.5v4h4" /><path d="M9 12h6" /><path d="M9 16h4" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  warning: <><path d="M12 3.8 2.8 19.5h18.4L12 3.8Z" /><path d="M12 9.5v4.5" /><circle cx="12" cy="16.8" r="0.8" fill="currentColor" /></>,
  mute: <><path d="M11 5 6.5 8.7H3.5v6.6h3L11 19V5Z" /><path d="m16 9 5 5" /><path d="m21 9-5 5" /></>,
  volume: <><path d="M11 5 6.5 8.7H3.5v6.6h3L11 19V5Z" /><path d="M15 9.2a4 4 0 0 1 0 5.6" /><path d="M17.8 6.5a8 8 0 0 1 0 11" /></>,
  ban: <><circle cx="12" cy="12" r="8.5" /><path d="m6 6 12 12" /></>,
  kick: <><path d="M14 4.5h4v15h-4" /><path d="M10 8.5 5.5 12 10 15.5" /><path d="M5.5 12H15" /></>,
  check: P('m4.5 12.5 5 5 10-10'),
  x: <><path d="m6 6 12 12" /><path d="m18 6-12 12" /></>,
  plus: <><path d="M12 5v14" /><path d="M5 12h14" /></>,
  trash: <><path d="M4.5 7h15" /><path d="M9.5 7V4.5h5V7" /><path d="M6.5 7l1 12.5h9l1-12.5" /><path d="M10 11v5" /><path d="M14 11v5" /></>,
  chevronDown: P('m6 9.5 6 6 6-6'),
  chevronRight: P('m9.5 6 6 6-6 6'),
  chevronUp: P('m6 14.5 6-6 6 6'),
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
  sparkles: <><path d="M12 3.5 13.6 8l4.5 1.6-4.5 1.6L12 15.7l-1.6-4.5L5.9 9.6 10.4 8 12 3.5Z" /><path d="m18.5 15 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" /></>,
  eye: <><path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M12 3.5c2.5 2.4 3.8 5.3 3.8 8.5s-1.3 6.1-3.8 8.5c-2.5-2.4-3.8-5.3-3.8-8.5S9.5 5.9 12 3.5Z" /></>,
  hash: <><path d="M9.5 4 7.5 20" /><path d="M16.5 4l-2 16" /><path d="M4.5 9h16" /><path d="M3.5 15h16" /></>,
  zap: P('M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z'),
  crown: <><path d="m3.5 8 4.2 3.5L12 5l4.3 6.5L20.5 8l-1.6 10H5.1L3.5 8Z" /></>,
  send: <><path d="M21 3.5 10.2 14.3" /><path d="M21 3.5 14.5 21l-4.3-6.7L3.5 10 21 3.5Z" /></>,
  alert: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V13" /><circle cx="12" cy="16.3" r="0.8" fill="currentColor" /></>,
  info: <><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="0.8" fill="currentColor" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" /><path d="M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" /><path d="M20 20v-4h-4" /></>,
  filter: P('M4 5.5h16l-6 7.2V19l-4 1.5v-7.8L4 5.5Z'),
  regex: <><path d="M17 5v6" /><path d="m14.2 6.5 5.6 3" /><path d="m19.8 6.5-5.6 3" /><circle cx="6" cy="17" r="1.3" /><path d="M11 8h2" /></>,
  smile: <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 14.2a4.5 4.5 0 0 0 7 0" /><circle cx="9" cy="9.8" r="0.8" fill="currentColor" /><circle cx="15" cy="9.8" r="0.8" fill="currentColor" /></>,
  heart: P('M12 20.5S3.5 15.6 3.5 9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.5c0 6.1-8.5 11-8.5 11Z'),
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  arrowUpRight: <><path d="M7 17 17 7" /><path d="M8.5 7H17v8.5" /></>,
  layers: <><path d="m12 3.5 8.5 4.7L12 12.9 3.5 8.2 12 3.5Z" /><path d="m3.5 12.2 8.5 4.7 8.5-4.7" /><path d="m3.5 16.2 8.5 4.7 8.5-4.7" /></>,
  bookmark: P('M6 3.5h12v17l-6-4-6 4v-17Z'),
  smartphone: <><rect x="6.5" y="2.8" width="11" height="18.4" rx="2.5" /><path d="M10.5 18.4h3" /></>,
};

const FILLED = new Set(['sparkles', 'zap']);

interface IconProps {
  name: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number;
}

export function Icon({ name, size = 20, className, style, strokeWidth = 1.8 }: IconProps) {
  return (
    <svg
      className={className}
      style={style}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name] ?? ICONS.shield}
    </svg>
  );
}

export function iconExists(name: string): boolean {
  return Boolean(ICONS[name]) || FILLED.has(name);
}
