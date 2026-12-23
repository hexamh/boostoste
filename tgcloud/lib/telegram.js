import { api, cache } from 'sdk';
import { db } from 'sdk';
import { and, eq } from 'sdk/db';
import { groupAdmins } from '../schema.js';
import { displayName } from './util.js';

export const ANONYMOUS_ADMIN_ID = 1087968824;

export async function getBotMe() {
  const hit = await cache.get('bot:me');
  if (hit && hit.id) return hit;
  const me = await api.getMe();
  const info = {
    id: me.id,
    username: me.username || '',
    firstName: me.first_name || 'Sentinel',
    name: me.first_name || 'Sentinel',
  };
  await cache.set('bot:me', info, { ttl: 3600 });
  return info;
}

export async function getGroupAdminIds(chatId) {
  const key = `admins:${chatId}`;
  const hit = await cache.get(key);
  if (Array.isArray(hit)) return hit;
  try {
    const admins = await api.getChatAdministrators({ chat_id: chatId });
    const ids = admins.map((a) => a.user?.id).filter(Boolean);
    await cache.set(key, ids, { ttl: 240 });
    return ids;
  } catch (e) {
    console.warn('getChatAdministrators failed', chatId, e?.description || e?.message);
    return [];
  }
}

export async function isGroupAdminFast(chatId, userId) {
  if (!userId) return false;
  if (userId === ANONYMOUS_ADMIN_ID) return true;
  const ids = await getGroupAdminIds(chatId);
  return ids.includes(userId);
}

export async function isChatAdminExact(chatId, userId) {
  if (!userId) return false;
  const key = `adm:${chatId}:${userId}`;
  const hit = await cache.get(key);
  if (hit !== null) return Boolean(hit);
  try {
    const member = await api.getChatMember({ chat_id: chatId, user_id: userId });
    const ok = member.status === 'creator' || member.status === 'administrator';
    await cache.set(key, ok, { ttl: 90 });
    return ok;
  } catch {
    return false;
  }
}

export async function isMessageFromAdmin(message) {
  if (!message?.from) return false;
  if (message.from.id === ANONYMOUS_ADMIN_ID && message.sender_chat?.id === message.chat?.id) return true;
  return isGroupAdminFast(message.chat.id, message.from.id);
}

export async function isBotAdmin(chatId) {
  const key = `botadm:${chatId}`;
  const hit = await cache.get(key);
  if (hit !== null) return Boolean(hit);
  try {
    const me = await getBotMe();
    const member = await api.getChatMember({ chat_id: chatId, user_id: me.id });
    const ok = member.status === 'administrator' || member.status === 'creator';
    await cache.set(key, ok, { ttl: 180 });
    return ok;
  } catch {
    return false;
  }
}

export async function invalidateAdminCache(chatId) {
  await cache.delete(`admins:${chatId}`);
}

export async function syncAdmins(chatId) {
  try {
    const admins = await api.getChatAdministrators({ chat_id: chatId });
    const rows = admins
      .filter((a) => a.user && !a.user.is_bot)
      .map((a) => ({
        chatId,
        userId: a.user.id,
        name: displayName(a.user),
        username: a.user.username || null,
        role: a.status === 'creator' ? 'creator' : 'administrator',
        updatedAt: new Date(),
      }));
    await db.delete(groupAdmins).where(eq(groupAdmins.chatId, chatId)).run();
    if (rows.length) await db.insert(groupAdmins).values(rows).run();
    const ids = admins.map((a) => a.user?.id).filter(Boolean);
    await cache.set(`admins:${chatId}`, ids, { ttl: 240 });
    return rows;
  } catch (e) {
    console.warn('syncAdmins failed', chatId, e?.description || e?.message);
    return [];
  }
}

export async function removeAdminRecord(chatId, userId) {
  await db.delete(groupAdmins).where(and(eq(groupAdmins.chatId, chatId), eq(groupAdmins.userId, userId))).run();
  await invalidateAdminCache(chatId);
}
