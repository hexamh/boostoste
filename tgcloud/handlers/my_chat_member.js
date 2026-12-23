import { api, db } from 'sdk';
import { eq } from 'sdk/db';
import { groups } from '../schema.js';
import { ensureGroup } from '../lib/settings.js';
import { getBotMe, syncAdmins, invalidateAdminCache } from '../lib/telegram.js';
import { sendHtml, buildIntro } from '../lib/ui.js';
import { escapeHtml } from '../lib/util.js';

export default async function (update) {
  const chat = update?.chat;
  if (!chat) return;
  if (chat.type !== 'group' && chat.type !== 'supergroup') return;
  const newStatus = update.new_chat_member?.status;
  const oldStatus = update.old_chat_member?.status;
  if (newStatus === 'left' || newStatus === 'kicked') {
    await db.update(groups).set({ active: false, botIsAdmin: false, updatedAt: new Date() }).where(eq(groups.chatId, chat.id)).run();
    await invalidateAdminCache(chat.id);
    return;
  }
  await ensureGroup(chat, update.from?.id ?? null);
  const isAdmin = newStatus === 'administrator' || newStatus === 'creator';
  let memberCount = 0;
  try {
    memberCount = await api.getChatMemberCount({ chat_id: chat.id });
  } catch {}
  const patch = { active: true, botIsAdmin: isAdmin, updatedAt: new Date() };
  if (memberCount > 0) patch.memberCount = memberCount;
  await db.update(groups).set(patch).where(eq(groups.chatId, chat.id)).run();
  await syncAdmins(chat.id);
  const wasAbsent = !oldStatus || oldStatus === 'left' || oldStatus === 'kicked';
  try {
    const me = await getBotMe();
    if (wasAbsent) {
      const intro = buildIntro(me.username || 'sentinel_bot');
      await sendHtml(chat.id, intro.text, { reply_markup: intro.keyboard });
    } else if (isAdmin && oldStatus !== 'administrator' && oldStatus !== 'creator') {
      await sendHtml(
        chat.id,
        `🛡️ <b>Thanks for promoting Sentinel!</b>\n\nI can now delete spam, mute flooders, verify new members and keep <b>${escapeHtml(chat.title || 'this group')}</b> clean.`,
      );
    }
  } catch (e) {
    console.warn('my_chat_member intro failed', e?.message);
  }
}
