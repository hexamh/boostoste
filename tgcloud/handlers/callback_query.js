import { api, db } from 'sdk';
import { eq } from 'sdk/db';
import { captcha, groups } from '../schema.js';
import { verifyCaptcha, expireCaptcha } from '../lib/onboarding.js';

async function answer(id, text, showAlert = false) {
  try {
    await api.answerCallbackQuery({ callback_query_id: id, text, show_alert: showAlert });
  } catch {}
}

export default async function (query) {
  const data = query?.data || '';
  if (!data.startsWith('cap:')) {
    await answer(query.id, 'This button is no longer active.');
    return;
  }
  const [, idRaw, answerRaw] = data.split(':');
  const capId = Number(idRaw);
  if (!Number.isFinite(capId)) {
    await answer(query.id, 'This challenge has expired.');
    return;
  }
  const row = await db.select().from(captcha).where(eq(captcha.id, capId)).get();
  if (!row) {
    await answer(query.id, 'This challenge has expired.');
    return;
  }
  if (row.status === 'verified') {
    await answer(query.id, 'You are already verified ✅');
    return;
  }
  if (row.status !== 'pending') {
    await answer(query.id, 'This challenge has expired.');
    return;
  }
  if (query.from?.id !== row.userId) {
    await answer(query.id, 'This challenge was sent to someone else 🙂');
    return;
  }
  if (row.expiresAt && new Date(row.expiresAt).getTime() < Date.now()) {
    await expireCaptcha(row);
    await answer(query.id, "Time's up — the challenge expired.");
    return;
  }
  if (String(answerRaw) !== String(row.answer)) {
    await answer(query.id, 'Not quite — try again 🤔');
    return;
  }
  let chatTitle = 'the group';
  try {
    const g = await db.select({ title: groups.title }).from(groups).where(eq(groups.chatId, row.chatId)).get();
    if (g?.title) chatTitle = g.title;
  } catch {}
  await verifyCaptcha(row, answerRaw, query.from, chatTitle);
  await answer(query.id, 'Verified! Welcome aboard 🎉');
}
