import { api } from 'sdk';
import { db } from 'sdk';
import { and, desc, eq } from 'sdk/db';
import { warns } from '../schema.js';
import { FULL_PERMISSIONS, MUTED_PERMISSIONS } from './config.js';
import { displayName } from './util.js';
import { logEvent } from './events.js';

export async function deleteMessage(chatId, messageId) {
  if (!messageId) return false;
  try {
    await api.deleteMessage({ chat_id: chatId, message_id: messageId });
    return true;
  } catch (e) {
    if (e?.code !== 400) console.warn('deleteMessage failed', e?.description || e?.message);
    return false;
  }
}

export async function deleteMessages(chatId, messageIds) {
  if (!messageIds?.length) return;
  try {
    await api.deleteMessages({ chat_id: chatId, message_ids: messageIds });
  } catch {
    for (const id of messageIds) await deleteMessage(chatId, id);
  }
}

export async function restrictIndefinitely(chatId, userId) {
  try {
    await api.restrictChatMember({
      chat_id: chatId,
      user_id: userId,
      permissions: MUTED_PERMISSIONS,
      use_independent_chat_permissions: true,
    });
    return true;
  } catch (e) {
    console.warn('restrict failed', e?.description || e?.message);
    return false;
  }
}

export async function muteMember(chatId, userId, seconds = 3600) {
  const until = Math.floor(Date.now() / 1000) + Math.max(30, Number(seconds) || 3600);
  try {
    await api.restrictChatMember({
      chat_id: chatId,
      user_id: userId,
      permissions: MUTED_PERMISSIONS,
      until_date: until,
      use_independent_chat_permissions: true,
    });
    return true;
  } catch (e) {
    console.warn('mute failed', e?.description || e?.message);
    return false;
  }
}

export async function unmuteMember(chatId, userId) {
  try {
    await api.restrictChatMember({
      chat_id: chatId,
      user_id: userId,
      permissions: FULL_PERMISSIONS,
      use_independent_chat_permissions: true,
    });
    return true;
  } catch (e) {
    console.warn('unmute failed', e?.description || e?.message);
    return false;
  }
}

export async function kickMember(chatId, userId) {
  try {
    await api.banChatMember({ chat_id: chatId, user_id: userId });
    try {
      await api.unbanChatMember({ chat_id: chatId, user_id: userId, only_if_banned: true });
    } catch (e) {
      console.warn('unban after kick failed', e?.description || e?.message);
    }
    return true;
  } catch (e) {
    console.warn('kick failed', e?.description || e?.message);
    return false;
  }
}

export async function banMember(chatId, userId) {
  try {
    await api.banChatMember({ chat_id: chatId, user_id: userId });
    return true;
  } catch (e) {
    console.warn('ban failed', e?.description || e?.message);
    return false;
  }
}

export async function unbanMember(chatId, userId) {
  try {
    await api.unbanChatMember({ chat_id: chatId, user_id: userId, only_if_banned: true });
    return true;
  } catch (e) {
    console.warn('unban failed', e?.description || e?.message);
    return false;
  }
}

export async function clearWarns(chatId, userId) {
  await db.delete(warns).where(and(eq(warns.chatId, chatId), eq(warns.userId, userId))).run();
}

export async function removeLastWarn(chatId, userId) {
  const row = await db.select().from(warns)
    .where(and(eq(warns.chatId, chatId), eq(warns.userId, userId)))
    .orderBy(desc(warns.createdAt), desc(warns.id)).limit(1).get();
  if (!row) return false;
  await db.delete(warns).where(eq(warns.id, row.id)).run();
  return true;
}

export async function addWarn({ chatId, user, reason, adminId, settings }) {
  const userName = displayName(user);
  await db.insert(warns).values({
    chatId,
    userId: user.id,
    userName,
    reason: (reason || 'No reason provided').slice(0, 300),
    adminId: adminId ?? null,
  }).run();
  const count = await db.$count(warns, and(eq(warns.chatId, chatId), eq(warns.userId, user.id)));
  let actionTaken = null;
  if (count >= settings.warnLimit) {
    actionTaken = settings.warnAction || 'kick';
    if (actionTaken === 'mute') await muteMember(chatId, user.id, settings.warnMuteSeconds);
    else if (actionTaken === 'kick') await kickMember(chatId, user.id);
    else if (actionTaken === 'ban') await banMember(chatId, user.id);
    await clearWarns(chatId, user.id);
    await logEvent(chatId, actionTaken, { userId: user.id, userName, detail: `Auto-${actionTaken} after ${count} warnings` });
  }
  await logEvent(chatId, 'warn', { userId: user.id, userName, detail: reason || 'No reason provided' });
  return { count, actionTaken };
}

export async function applyAction({ action, chatId, user, settings, reason, adminId }) {
  if (action === 'delete') return { actionTaken: null };
  if (action === 'warn') {
    const res = await addWarn({ chatId, user, reason, adminId, settings });
    return { actionTaken: res.actionTaken, warnCount: res.count };
  }
  if (action === 'mute') {
    await muteMember(chatId, user.id, settings.warnMuteSeconds || 3600);
    await logEvent(chatId, 'mute', { userId: user.id, userName: displayName(user), detail: reason || '' });
    return { actionTaken: 'mute' };
  }
  if (action === 'kick') {
    await kickMember(chatId, user.id);
    await logEvent(chatId, 'kick', { userId: user.id, userName: displayName(user), detail: reason || '' });
    return { actionTaken: 'kick' };
  }
  if (action === 'ban') {
    await banMember(chatId, user.id);
    await logEvent(chatId, 'ban', { userId: user.id, userName: displayName(user), detail: reason || '' });
    return { actionTaken: 'ban' };
  }
  return { actionTaken: null };
}
