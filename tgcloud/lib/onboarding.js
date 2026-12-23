import { cache, db, tasks } from 'sdk';
import { eq } from 'sdk/db';
import { captcha, groups } from '../schema.js';
import { getSettingsCached } from './settings.js';
import {
  restrictIndefinitely, deleteMessage, unmuteMember, kickMember,
} from './actions.js';
import { logEvent, notifyLogChannel } from './events.js';
import {
  sendHtml, welcomeText, goodbyeText, captchaMessage, captchaKeyboard,
} from './ui.js';
import { randomInt, shuffle, displayName } from './util.js';

function buildCaptchaText(chatTitle, user, a, b, timeout) {
  return captchaMessage(chatTitle, user, a, b, timeout);
}

export async function sendWelcome(chatId, chatTitle, user, settings) {
  if (!settings.welcomeEnabled) return;
  let count = '';
  try {
    const g = await db.select({ memberCount: groups.memberCount }).from(groups).where(eq(groups.chatId, chatId)).get();
    if (g) count = g.memberCount;
  } catch {}
  const text = welcomeText(settings, user, chatTitle, count);
  if (text?.trim()) await sendHtml(chatId, text);
}

export async function handleMemberJoin(chat, user) {
  if (!chat || !user || user.is_bot) return;
  const fresh = await cache.add(`join:${chat.id}:${user.id}`, 1, { ttl: 90 });
  if (!fresh) return;
  const settings = await getSettingsCached(chat.id);
  const name = displayName(user);
  await logEvent(chat.id, 'join', { userId: user.id, userName: name });
  try {
    const g = await db.select().from(groups).where(eq(groups.chatId, chat.id)).get();
    if (g) await db.update(groups).set({ memberCount: Math.max(0, (g.memberCount || 0) + 1), updatedAt: new Date() }).where(eq(groups.id, g.id)).run();
  } catch {}

  if (settings.captchaEnabled) {
    await restrictIndefinitely(chat.id, user.id);
    const a = randomInt(2, 9);
    const b = randomInt(1, 9);
    const answer = String(a + b);
    const pool = new Set([answer]);
    while (pool.size < 4) {
      const candidate = a + b + randomInt(-4, 4);
      if (candidate > 0) pool.add(String(candidate));
    }
    const options = shuffle([...pool]);
    const expiresAt = new Date(Date.now() + (settings.captchaTimeout || 120) * 1000);
    const inserted = await db.insert(captcha).values({
      chatId: chat.id,
      userId: user.id,
      userName: name,
      answer,
      status: 'pending',
      expiresAt,
    }).returning();
    const row = Array.isArray(inserted) ? inserted[0] : inserted;
    if (!row?.id) return;
    const msg = await sendHtml(
      chat.id,
      buildCaptchaText(chat.title || 'the group', user, a, b, settings.captchaTimeout || 120),
      { reply_markup: captchaKeyboard(row.id, options) },
    );
    if (msg?.message_id) {
      await db.update(captcha).set({ messageId: msg.message_id }).where(eq(captcha.id, row.id)).run();
    }
    try {
      await tasks.enqueue('captchaTimeout', {
        captchaId: row.id,
        chatId: chat.id,
        userId: user.id,
        messageId: msg?.message_id ?? null,
      }, { delay: Math.max(30, settings.captchaTimeout || 120) });
    } catch (e) {
      console.warn('captchaTimeout enqueue failed', e?.type || e?.message);
    }
    return;
  }

  await sendWelcome(chat.id, chat.title || 'the group', user, settings);
}

export async function handleMemberLeave(chat, user) {
  if (!chat || !user) return;
  const fresh = await cache.add(`leave:${chat.id}:${user.id}`, 1, { ttl: 90 });
  if (!fresh) return;
  const settings = await getSettingsCached(chat.id);
  const name = displayName(user);
  await logEvent(chat.id, 'leave', { userId: user.id, userName: name });
  try {
    const g = await db.select().from(groups).where(eq(groups.chatId, chat.id)).get();
    if (g) await db.update(groups).set({ memberCount: Math.max(0, (g.memberCount || 0) - 1), updatedAt: new Date() }).where(eq(groups.id, g.id)).run();
  } catch {}
  if (settings.goodbyeEnabled && settings.goodbyeText?.trim()) {
    await sendHtml(chat.id, goodbyeText(settings, user, chat.title || 'the group'));
  }
}

export async function verifyCaptcha(captchaRow, answer, clicker, chatTitle) {
  const settings = await getSettingsCached(captchaRow.chatId);
  await db.update(captcha).set({ status: 'verified' }).where(eq(captcha.id, captchaRow.id)).run();
  if (captchaRow.messageId) await deleteMessage(captchaRow.chatId, captchaRow.messageId);
  await unmuteMember(captchaRow.chatId, captchaRow.userId);
  await logEvent(captchaRow.chatId, 'captcha_pass', {
    userId: captchaRow.userId,
    userName: captchaRow.userName || displayName(clicker),
    detail: 'Verified human',
  });
  if (settings.welcomeEnabled) {
    await sendWelcome(captchaRow.chatId, chatTitle || 'the group', clicker, settings);
  } else {
    await sendHtml(captchaRow.chatId, `✅ <b>${captchaRow.userName || displayName(clicker)}</b> is verified. Welcome aboard!`);
  }
}

export async function expireCaptcha(captchaRow) {
  await db.update(captcha).set({ status: 'expired' }).where(eq(captcha.id, captchaRow.id)).run();
  if (captchaRow.messageId) await deleteMessage(captchaRow.chatId, captchaRow.messageId);
  await kickMember(captchaRow.chatId, captchaRow.userId);
  await logEvent(captchaRow.chatId, 'captcha_fail', {
    userId: captchaRow.userId,
    userName: captchaRow.userName,
    detail: 'Captcha timed out',
  });
  const settings = await getSettingsCached(captchaRow.chatId);
  await notifyLogChannel(settings, `⏱ <b>Captcha timeout</b>\n${captchaRow.userName || 'A member'} didn't verify in time and was removed.`);
}

