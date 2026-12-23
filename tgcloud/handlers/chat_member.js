import { db } from 'sdk';
import { and, eq } from 'sdk/db';
import { groupAdmins } from '../schema.js';
import { ensureGroup } from '../lib/settings.js';
import { handleMemberJoin, handleMemberLeave } from '../lib/onboarding.js';
import { invalidateAdminCache, getBotMe } from '../lib/telegram.js';
import { displayName } from '../lib/util.js';

export default async function (update) {
  const chat = update?.chat;
  if (!chat) return;
  if (chat.type !== 'group' && chat.type !== 'supergroup') return;
  const member = update.new_chat_member?.user;
  if (!member) return;
  try {
    const me = await getBotMe();
    if (member.id === me.id) return;
    const oldStatus = update.old_chat_member?.status;
    const newStatus = update.new_chat_member?.status;
    const wasGone = !oldStatus || oldStatus === 'left' || oldStatus === 'kicked';
    const isGone = newStatus === 'left' || newStatus === 'kicked';
    const isAdmin = newStatus === 'administrator' || newStatus === 'creator';
    const wasAdmin = oldStatus === 'administrator' || oldStatus === 'creator';

    if (wasGone && !isGone) {
      await ensureGroup(chat).catch(() => {});
      await handleMemberJoin(chat, member);
    } else if (!wasGone && isGone) {
      await handleMemberLeave(chat, member);
    }

    if (member.is_bot) return;
    if (isAdmin) {
      await db.delete(groupAdmins).where(and(eq(groupAdmins.chatId, chat.id), eq(groupAdmins.userId, member.id))).run();
      await db.insert(groupAdmins).values({
        chatId: chat.id,
        userId: member.id,
        name: displayName(member),
        username: member.username || null,
        role: newStatus === 'creator' ? 'creator' : 'administrator',
        updatedAt: new Date(),
      }).run();
      await invalidateAdminCache(chat.id);
    } else if (wasAdmin) {
      await db.delete(groupAdmins).where(and(eq(groupAdmins.chatId, chat.id), eq(groupAdmins.userId, member.id))).run();
      await invalidateAdminCache(chat.id);
    }
  } catch (e) {
    console.warn('chat_member failed', e?.message || e);
  }
}
