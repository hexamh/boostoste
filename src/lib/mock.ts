import type {
  AdminItem, BlacklistItem, Bootstrap, GroupDetail, GroupSummary, Settings, WarnItem,
} from '../types';

const now = Date.now();
const ago = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

const baseSettings: Settings = {
  antiSpam: true, floodLimit: 6, floodWindow: 10, floodAction: 'mute', floodMuteSeconds: 300,
  blockLinks: true, blockForwards: false, blockStickers: false, blockGifs: false, blockDocuments: false,
  allowedDomains: ['youtube.com', 'github.com'], captchaEnabled: true, captchaTimeout: 120,
  welcomeEnabled: true,
  welcomeText: '👋 Welcome, {name}, to <b>{chat}</b>!\n\nPlease read the rules and enjoy your stay. 🌿',
  goodbyeEnabled: false, goodbyeText: '👋 {name} has left the chat. Take care!',
  rulesText: '1. Be kind and respectful.\n2. No spam, links or advertising.\n3. Keep conversations on topic.',
  warnLimit: 3, warnAction: 'kick', warnMuteSeconds: 3600, logChannelId: null, deleteCommands: true,
  updatedAt: ago(42),
};

const secondSettings: Settings = {
  ...baseSettings,
  floodLimit: 5, floodAction: 'warn', blockForwards: true, blockStickers: true,
  captchaEnabled: false, allowedDomains: ['notion.so'], warnLimit: 2, warnAction: 'mute',
  logChannelId: -1001987654321,
};

interface MockGroup {
  summary: GroupSummary;
  detail: Omit<GroupDetail, 'group'>;
}

function buildGroups(): Record<number, MockGroup> {
  const g1: MockGroup = {
    summary: {
      chatId: -1001887345012, title: 'Design Lounge', username: 'designlounge', type: 'supergroup',
      memberCount: 2480, active: true, botIsAdmin: true, role: 'creator',
    },
    detail: {
      settings: { ...baseSettings, allowedDomains: [...baseSettings.allowedDomains] },
      blacklist: [
        { id: 1, pattern: 'crypto pump', isRegex: false, action: 'delete', createdAt: ago(320) },
        { id: 2, pattern: 'free followers', isRegex: false, action: 'warn', createdAt: ago(180) },
        { id: 3, pattern: 'https?://(bit\\.ly|tinyurl\\.com)/\\S+', isRegex: true, action: 'ban', createdAt: ago(90) },
      ] as BlacklistItem[],
      stats: { members: 2480, actions24h: 34, spamBlocked24h: 21, joins24h: 18, captchaPass24h: 16, warnings: 4, messagesToday: 1264 },
      events: [
        { id: 9, type: 'blocklist', userId: 501, userName: 'promo_king', detail: 'Blocked word “free followers”', createdAt: ago(4) },
        { id: 8, type: 'captcha_pass', userId: 502, userName: 'Maya Lin', detail: 'Verified human', createdAt: ago(12) },
        { id: 7, type: 'join', userId: 503, userName: 'Theo Park', detail: null, createdAt: ago(23) },
        { id: 6, type: 'flood', userId: 504, userName: 'Rapid Ravi', detail: 'Sent 6 messages in 10s', createdAt: ago(41) },
        { id: 5, type: 'mute', userId: 504, userName: 'Rapid Ravi', detail: 'Flooding the chat', createdAt: ago(41) },
        { id: 4, type: 'link', userId: 505, userName: 'Linky Lou', detail: 'Blocked link: https://spam.example', createdAt: ago(67) },
        { id: 3, type: 'warn', userId: 506, userName: 'Sam Rivera', detail: 'Off-topic promotion', createdAt: ago(96) },
        { id: 2, type: 'spam_deleted', userId: 507, userName: 'Gif Goblin', detail: 'GIF blocked', createdAt: ago(132) },
        { id: 1, type: 'captcha_fail', userId: 508, userName: 'Quiet Guest', detail: 'Captcha timed out', createdAt: ago(180) },
      ],
      warns: [
        { id: 11, userId: 506, userName: 'Sam Rivera', reason: 'Off-topic promotion', adminId: 1, createdAt: ago(96) },
        { id: 10, userId: 509, userName: 'Ava Stone', reason: 'Repeated off-topic links', adminId: 1, createdAt: ago(260) },
        { id: 9, userId: 510, userName: 'Noah Kim', reason: 'Spamming stickers', adminId: 1, createdAt: ago(540) },
        { id: 8, userId: 511, userName: 'Ivy Chen', reason: 'Rude language', adminId: 1, createdAt: ago(880) },
      ] as WarnItem[],
      admins: [
        { userId: 1, name: 'Alex Morgan', username: 'alexmorgan', role: 'creator' },
        { userId: 2, name: 'Maya Lin', username: 'mayalin', role: 'administrator' },
        { userId: 3, name: 'Theo Park', username: 'theopark', role: 'administrator' },
      ] as AdminItem[],
    },
  };
  const g2: MockGroup = {
    summary: {
      chatId: -1001755309988, title: 'Indie Makers', username: 'indiemakers', type: 'supergroup',
      memberCount: 864, active: true, botIsAdmin: false, role: 'administrator',
    },
    detail: {
      settings: { ...secondSettings, allowedDomains: [...secondSettings.allowedDomains] },
      blacklist: [
        { id: 4, pattern: 'dm me', isRegex: false, action: 'mute', createdAt: ago(200) },
        { id: 5, pattern: 'guaranteed profit', isRegex: false, action: 'delete', createdAt: ago(120) },
      ],
      stats: { members: 864, actions24h: 9, spamBlocked24h: 6, joins24h: 5, captchaPass24h: 0, warnings: 2, messagesToday: 342 },
      events: [
        { id: 5, type: 'flood', userId: 601, userName: 'Turbo Tom', detail: 'Sent 5 messages in 10s', createdAt: ago(18) },
        { id: 4, type: 'warn', userId: 601, userName: 'Turbo Tom', detail: 'Flooding the chat', createdAt: ago(18) },
        { id: 3, type: 'join', userId: 602, userName: 'Nora Vale', detail: null, createdAt: ago(52) },
        { id: 2, type: 'link', userId: 603, userName: 'Promo Dan', detail: 'Blocked link: https://win.big', createdAt: ago(110) },
        { id: 1, type: 'spam_deleted', userId: 604, userName: 'Sticker Sam', detail: 'Sticker blocked', createdAt: ago(200) },
      ],
      warns: [
        { id: 21, userId: 601, userName: 'Turbo Tom', reason: 'Flooding the chat', adminId: 4, createdAt: ago(18) },
        { id: 22, userId: 605, userName: 'Eli Brooks', reason: 'Self-promotion', adminId: 4, createdAt: ago(400) },
      ],
      admins: [
        { userId: 4, name: 'Alex Morgan', username: 'alexmorgan', role: 'creator' },
        { userId: 5, name: 'Nora Vale', username: 'noravale', role: 'administrator' },
      ],
    },
  };
  return {
    [g1.summary.chatId]: g1,
    [g2.summary.chatId]: g2,
  };
}

let groups = buildGroups();
let nextId = 100;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function detailFor(chatId: number): GroupDetail {
  const entry = groups[chatId];
  if (!entry) throw new Error('Group not found.');
  return clone({ group: { ...entry.summary }, ...entry.detail }) as GroupDetail;
}

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), 240));
}

export async function mockCall<T>(name: string, input: Record<string, unknown>): Promise<T> {
  const chatId = Number(input.chatId);
  switch (name) {
    case 'getBootstrap': {
      const result: Bootstrap = {
        user: { id: 1, firstName: 'Alex', lastName: 'Morgan', username: 'alexmorgan' },
        bot: { id: 900001, username: 'sentinel_bot', name: 'Sentinel' },
        groups: Object.values(groups).map((g) => ({ ...g.summary })),
      };
      return delay(result as T);
    }
    case 'getGroup':
      return delay(detailFor(chatId) as T);
    case 'updateSettings': {
      const entry = groups[chatId];
      if (!entry) throw new Error('Group not found.');
      entry.detail.settings = { ...entry.detail.settings, ...(input.patch as Partial<Settings>), updatedAt: new Date().toISOString() };
      return delay(clone(entry.detail.settings) as T);
    }
    case 'addBlocklist': {
      const entry = groups[chatId];
      if (!entry) throw new Error('Group not found.');
      const pattern = String(input.pattern || '').trim();
      if (!pattern) throw new Error('Enter a word or pattern.');
      if (input.isRegex) {
        try { new RegExp(pattern, 'iu'); } catch { throw new Error('That regular expression is not valid.'); }
      }
      if (entry.detail.blacklist.some((b) => b.pattern === pattern && b.isRegex === Boolean(input.isRegex))) {
        throw new Error('That entry is already on the blocklist.');
      }
      const item: BlacklistItem = {
        id: nextId++, pattern, isRegex: Boolean(input.isRegex),
        action: (input.action as BlacklistItem['action']) || 'delete',
        createdAt: new Date().toISOString(),
      };
      entry.detail.blacklist.unshift(item);
      return delay({ item: clone(item) } as T);
    }
    case 'removeBlocklist': {
      const entry = groups[chatId];
      if (entry) entry.detail.blacklist = entry.detail.blacklist.filter((b) => b.id !== Number(input.id));
      return delay({ ok: true } as T);
    }
    case 'removeWarn': {
      const entry = groups[chatId];
      if (entry) {
        entry.detail.warns = entry.detail.warns.filter((w) => w.id !== Number(input.warnId));
        entry.detail.stats.warnings = entry.detail.warns.length;
      }
      return delay({ ok: true } as T);
    }
    case 'clearWarns': {
      const entry = groups[chatId];
      if (entry) {
        entry.detail.warns = entry.detail.warns.filter((w) => w.userId !== Number(input.userId));
        entry.detail.stats.warnings = entry.detail.warns.length;
      }
      return delay({ ok: true } as T);
    }
    default:
      throw new Error(`Unknown endpoint: ${name}`);
  }
}
