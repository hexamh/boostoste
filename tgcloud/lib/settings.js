import { db, cache } from 'sdk';
import { eq } from 'sdk/db';
import { groups, settings, blacklist, warns, events, captcha, groupAdmins } from '../schema.js';
import { DEFAULT_SETTINGS, WARN_ACTIONS, FLOOD_ACTIONS } from './config.js';
import { normalizeDomain } from './util.js';

const BOOL_KEYS = [
  'antiSpam', 'blockLinks', 'blockForwards', 'blockStickers', 'blockGifs', 'blockDocuments',
  'captchaEnabled', 'welcomeEnabled', 'goodbyeEnabled', 'deleteCommands',
];
const NUM_KEYS = {
  floodLimit: [2, 20], floodWindow: [3, 120], captchaTimeout: [30, 600],
  warnLimit: [1, 10], floodMuteSeconds: [30, 2592000], warnMuteSeconds: [30, 2592000],
};
const TEXT_KEYS = { welcomeText: 1200, goodbyeText: 1200, rulesText: 2500 };
const ENUM_KEYS = { floodAction: FLOOD_ACTIONS, warnAction: WARN_ACTIONS };

export function normalizeSettings(row) {
  if (!row) return { ...DEFAULT_SETTINGS, allowedDomains: [] };
  const out = { ...DEFAULT_SETTINGS };
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    if (row[k] !== undefined && row[k] !== null) out[k] = row[k];
  }
  out.allowedDomains = Array.isArray(out.allowedDomains) ? out.allowedDomains : [];
  return out;
}

export function sanitizeSettingsPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('Invalid settings payload.');
  const clean = {};
  for (const key of BOOL_KEYS) {
    if (key in patch) {
      if (typeof patch[key] !== 'boolean') throw new Error(`${key} must be true or false.`);
      clean[key] = patch[key];
    }
  }
  for (const [key, [min, max]] of Object.entries(NUM_KEYS)) {
    if (key in patch) {
      const n = Number(patch[key]);
      if (!Number.isFinite(n)) throw new Error(`${key} must be a number.`);
      clean[key] = Math.min(Math.max(Math.round(n), min), max);
    }
  }
  for (const [key, limit] of Object.entries(TEXT_KEYS)) {
    if (key in patch) {
      if (typeof patch[key] !== 'string') throw new Error(`${key} must be text.`);
      clean[key] = patch[key].slice(0, limit);
    }
  }
  for (const [key, allowed] of Object.entries(ENUM_KEYS)) {
    if (key in patch) {
      if (!allowed.includes(patch[key])) throw new Error(`${key} is not a valid action.`);
      clean[key] = patch[key];
    }
  }
  if ('allowedDomains' in patch) {
    if (!Array.isArray(patch.allowedDomains)) throw new Error('allowedDomains must be a list.');
    const seen = new Set();
    for (const d of patch.allowedDomains) {
      const norm = normalizeDomain(d);
      if (norm) seen.add(norm);
      if (seen.size >= 40) break;
    }
    clean.allowedDomains = [...seen];
  }
  if ('logChannelId' in patch) {
    const raw = patch.logChannelId;
    if (raw === null || raw === '' || raw === undefined) clean.logChannelId = null;
    else {
      const n = Number(raw);
      if (!Number.isFinite(n) || !Number.isInteger(n) || n === 0) throw new Error('Log channel id must be a number like -1001234567890.');
      clean.logChannelId = n;
    }
  }
  if (!Object.keys(clean).length) throw new Error('No valid settings to update.');
  return clean;
}

export async function getSettings(chatId) {
  let row = await db.select().from(settings).where(eq(settings.chatId, chatId)).get();
  if (!row) {
    await db.insert(settings).values({ chatId }).onConflictDoNothing({ target: settings.chatId }).run();
    row = await db.select().from(settings).where(eq(settings.chatId, chatId)).get();
  }
  return normalizeSettings(row);
}

export async function getSettingsCached(chatId) {
  const key = `gs:${chatId}`;
  const hit = await cache.get(key);
  if (hit && typeof hit === 'object') return normalizeSettings(hit);
  const value = await getSettings(chatId);
  await cache.set(key, value, { ttl: 60 });
  return value;
}

export async function invalidateSettings(chatId) {
  await cache.delete(`gs:${chatId}`);
}

export async function updateSettings(chatId, patch) {
  const clean = sanitizeSettingsPatch(patch);
  await getSettings(chatId);
  await db.update(settings).set({ ...clean, updatedAt: new Date() }).where(eq(settings.chatId, chatId)).run();
  await invalidateSettings(chatId);
  return getSettings(chatId);
}

export async function ensureGroup(chat, addedBy = null) {
  const existing = await db.select().from(groups).where(eq(groups.chatId, chat.id)).get();
  if (existing) {
    const nextTitle = chat.title || existing.title;
    const nextUsername = chat.username ?? null;
    if (nextTitle !== existing.title || nextUsername !== existing.username) {
      await db.update(groups).set({ title: nextTitle, username: nextUsername, updatedAt: new Date() }).where(eq(groups.id, existing.id)).run();
    }
    return existing;
  }
  await db.insert(groups).values({
    chatId: chat.id,
    title: chat.title || 'Group',
    username: chat.username ?? null,
    type: chat.type || 'supergroup',
    active: true,
    addedBy: addedBy ?? null,
  }).onConflictDoNothing({ target: groups.chatId }).run();
  await getSettings(chat.id);
  return db.select().from(groups).where(eq(groups.chatId, chat.id)).get();
}

export async function migrateGroup(oldChatId, newChatId) {
  if (!oldChatId || !newChatId || oldChatId === newChatId) return;
  for (const table of [settings, blacklist, warns, events, captcha, groupAdmins]) {
    await db.update(table).set({ chatId: newChatId }).where(eq(table.chatId, oldChatId)).run();
  }
  await db.update(groups).set({ chatId: newChatId, updatedAt: new Date() }).where(eq(groups.chatId, oldChatId)).run();
  await invalidateSettings(oldChatId);
  await invalidateSettings(newChatId);
}
