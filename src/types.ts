export type ModAction = 'delete' | 'warn' | 'mute' | 'kick' | 'ban';
export type FloodAction = 'warn' | 'mute' | 'kick' | 'ban';
export type WarnAction = 'mute' | 'kick' | 'ban';

export interface GroupSummary {
  chatId: number;
  title: string;
  username: string | null;
  type: string;
  memberCount: number;
  active: boolean;
  botIsAdmin: boolean;
  role: string;
}

export interface Settings {
  antiSpam: boolean;
  floodLimit: number;
  floodWindow: number;
  floodAction: FloodAction;
  floodMuteSeconds: number;
  blockLinks: boolean;
  blockForwards: boolean;
  blockStickers: boolean;
  blockGifs: boolean;
  blockDocuments: boolean;
  allowedDomains: string[];
  captchaEnabled: boolean;
  captchaTimeout: number;
  welcomeEnabled: boolean;
  welcomeText: string;
  goodbyeEnabled: boolean;
  goodbyeText: string;
  rulesText: string;
  warnLimit: number;
  warnAction: WarnAction;
  warnMuteSeconds: number;
  logChannelId: number | null;
  deleteCommands: boolean;
  updatedAt?: string;
}

export interface BlacklistItem {
  id: number;
  pattern: string;
  isRegex: boolean;
  action: ModAction;
  createdAt: string;
}

export interface ActivityEvent {
  id: number;
  type: string;
  userId: number | null;
  userName: string | null;
  detail: string | null;
  createdAt: string;
}

export interface WarnItem {
  id: number;
  userId: number;
  userName: string;
  reason: string;
  adminId: number | null;
  createdAt: string;
}

export interface AdminItem {
  userId: number;
  name: string;
  username: string | null;
  role: string;
}

export interface Stats {
  members: number;
  actions24h: number;
  spamBlocked24h: number;
  joins24h: number;
  captchaPass24h: number;
  warnings: number;
  messagesToday: number;
}

export interface GroupInfo {
  chatId: number;
  title: string;
  username: string | null;
  type: string;
  memberCount: number;
  active: boolean;
  botIsAdmin: boolean;
}

export interface GroupDetail {
  group: GroupInfo;
  settings: Settings;
  blacklist: BlacklistItem[];
  stats: Stats;
  events: ActivityEvent[];
  warns: WarnItem[];
  admins: AdminItem[];
}

export interface Bootstrap {
  user: { id: number; firstName: string; lastName: string; username: string };
  bot: { id: number; username: string; name: string };
  groups: GroupSummary[];
}

export type TabId = 'overview' | 'protect' | 'welcome' | 'activity';
export type ToastKind = 'success' | 'error' | 'info';
export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}
