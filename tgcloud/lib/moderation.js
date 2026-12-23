import { cache, db } from 'sdk';
import { eq } from 'sdk/db';
import { blacklist } from '../schema.js';
import { applyAction, deleteMessage } from './actions.js';
import { logEvent, notifyLogChannel } from './events.js';
import { escapeHtml, displayName } from './util.js';

export async function invalidateBlacklist(chatId) {
  await cache.delete(`bl:${chatId}`);
}

export async function getBlacklistCached(chatId) {
  const key = `bl:${chatId}`;
  const hit = await cache.get(key);
  if (Array.isArray(hit)) return hit;
  const rows = await db.select().from(blacklist).where(eq(blacklist.chatId, chatId)).all();
  const items = rows.map((r) => ({ id: r.id, pattern: r.pattern, isRegex: r.isRegex, action: r.action }));
  await cache.set(key, items, { ttl: 120 });
  return items;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function matchesBlacklist(text, item) {
  if (!text) return false;
  try {
    if (item.isRegex) return new RegExp(item.pattern, 'iu').test(text);
    const body = escapeRegex(item.pattern);
    return new RegExp(`(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])`, 'iu').test(text);
  } catch {
    return text.toLowerCase().includes(String(item.pattern).toLowerCase());
  }
}

const URL_SCAN = /\b(?:https?:\/\/|www\.|t\.me\/|telegram\.me\/|telegram\.dog\/)[^\s<>"']+/gi;

function normalizeCandidate(raw) {
  let value = String(raw || '').trim().replace(/[),.;!?]+$/, '');
  if (!value) return null;
  const scheme = value.match(/^([a-z][a-z0-9+.-]*):\/\//i);
  if (scheme) {
    const proto = scheme[1].toLowerCase();
    if (proto !== 'http' && proto !== 'https') return null;
    value = value.slice(scheme[0].length);
  }
  const cut = value.search(/[/?#]/);
  let authority = cut === -1 ? value : value.slice(0, cut);
  const rest = cut === -1 ? '' : value.slice(cut);
  authority = authority.replace(/^[^@]*@/, '');
  const host = authority.replace(/:\d+$/, '').toLowerCase().replace(/^www\./, '');
  if (!host || host.length > 253 || !/^[a-z0-9.-]+$/.test(host) || !host.includes('.')) return null;
  if (host.startsWith('.') || host.endsWith('.') || host.includes('..')) return null;
  const proto = scheme ? `${scheme[1].toLowerCase()}:` : 'https:';
  return { host, url: `${proto}//${authority}${rest}` };
}

export function extractLinks(message) {
  const found = [];
  const sources = [
    { text: message.text || '', entities: message.entities || [] },
    { text: message.caption || '', entities: message.caption_entities || [] },
  ];
  for (const src of sources) {
    if (!src.text) continue;
    for (const ent of src.entities) {
      if (ent.type === 'text_link' && ent.url) {
        const n = normalizeCandidate(ent.url);
        if (n) found.push(n);
      } else if (ent.type === 'url') {
        const slice = src.text.slice(ent.offset, ent.offset + ent.length);
        const n = normalizeCandidate(slice);
        if (n) found.push(n);
      }
    }
    for (const match of src.text.matchAll(URL_SCAN)) {
      const n = normalizeCandidate(match[0]);
      if (n) found.push(n);
    }
  }
  const seen = new Set();
  return found.filter((l) => {
    const key = `${l.host}|${l.url}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isAllowedHost(host, allowedDomains = []) {
  return allowedDomains.some((domain) => {
    const d = String(domain || '').toLowerCase();
    return d && (host === d || host.endsWith(`.${d}`));
  });
}

async function report(settings, chatId, type, user, detail, extra) {
  await logEvent(chatId, type, { userId: user?.id, userName: displayName(user), detail });
  if (!settings.logChannelId) return;
  const lines = [`🛡️ <b>Sentinel action</b>`, `<b>Type:</b> ${escapeHtml(type)}`];
  if (user) lines.push(`<b>Member:</b> ${escapeHtml(displayName(user))} (<code>${user.id}</code>)`);
  lines.push(`<b>Reason:</b> ${escapeHtml(detail)}`);
  if (extra) lines.push(extra);
  await notifyLogChannel(settings, lines.join('\n'));
}

export async function moderateMessage(message, settings, options = {}) {
  const chatId = message.chat.id;
  const user = message.from;
  if (!user || user.is_bot || !settings) return false;
  const chatType = message.chat.type;
  if (chatType !== 'group' && chatType !== 'supergroup') return false;
  const text = message.text || message.caption || '';
  const authorId = user.id;

  if (!options.skipFlood && settings.antiSpam) {
    const count = await cache.incr(`fl:${chatId}:${authorId}`, 1, { ttl: Math.max(3, settings.floodWindow || 10) });
    if (count >= (settings.floodLimit || 6)) {
      await deleteMessage(chatId, message.message_id);
      const lock = await cache.add(`fla:${chatId}:${authorId}`, 1, { ttl: Math.max((settings.floodWindow || 10) * 2, 20) });
      await report(settings, chatId, 'flood', user, `Sent ${count} messages in ${settings.floodWindow || 10}s`);
      if (lock) {
        if (settings.floodAction === 'mute') {
          await applyAction({ action: 'mute', chatId, user, settings: { ...settings, warnMuteSeconds: settings.floodMuteSeconds }, reason: 'Flooding the chat' });
        } else {
          await applyAction({ action: settings.floodAction || 'mute', chatId, user, settings, reason: 'Flooding the chat' });
        }
      }
      return true;
    }
  }

  if (settings.blockStickers && message.sticker) {
    await deleteMessage(chatId, message.message_id);
    await report(settings, chatId, 'spam_deleted', user, 'Sticker blocked');
    return true;
  }
  if (settings.blockGifs && message.animation) {
    await deleteMessage(chatId, message.message_id);
    await report(settings, chatId, 'spam_deleted', user, 'GIF blocked');
    return true;
  }
  if (settings.blockDocuments && message.document) {
    await deleteMessage(chatId, message.message_id);
    await report(settings, chatId, 'spam_deleted', user, 'Document blocked');
    return true;
  }
  if (settings.blockForwards && (message.forward_origin || message.forward_date || message.forward_from || message.forward_from_chat)) {
    await deleteMessage(chatId, message.message_id);
    await report(settings, chatId, 'spam_deleted', user, 'Forwarded message blocked');
    return true;
  }

  if (settings.blockLinks && text) {
    const links = extractLinks(message);
    const blocked = links.find((l) => !isAllowedHost(l.host, settings.allowedDomains || []));
    if (blocked) {
      await deleteMessage(chatId, message.message_id);
      await report(settings, chatId, 'link', user, `Blocked link: ${blocked.url}`);
      return true;
    }
  }

  if (text && !options.skipBlacklist) {
    const items = await getBlacklistCached(chatId);
    const hit = items.find((item) => matchesBlacklist(text, item));
    if (hit) {
      await deleteMessage(chatId, message.message_id);
      const label = hit.isRegex ? 'Blocked pattern' : `Blocked word “${escapeHtml(hit.pattern)}”`;
      await report(settings, chatId, 'blocklist', user, label);
      await applyAction({
        action: hit.action || 'delete',
        chatId,
        user,
        settings,
        reason: `Blocked content: ${hit.pattern}`,
      });
      return true;
    }
  }

  return false;
}
