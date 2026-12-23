import { cache } from 'sdk';
import { ensureGroup, getSettingsCached, migrateGroup } from '../lib/settings.js';
import { getBotMe, isMessageFromAdmin } from '../lib/telegram.js';
import { moderateMessage } from '../lib/moderation.js';
import { handleMemberJoin, handleMemberLeave } from '../lib/onboarding.js';
import { handleCommand } from '../lib/commands.js';
import { sendHtml, buildPrivateWelcome } from '../lib/ui.js';
import { dayKey } from '../lib/util.js';

export default async function (message) {
  if (!message?.chat) return;
  const chat = message.chat;

  // Private chat: friendly welcome + Mini App launcher
  if (chat.type === 'private') {
    try {
      const me = await getBotMe();
      const { text, keyboard } = buildPrivateWelcome(message.from, me.username || 'sentinel_bot');
      await sendHtml(chat.id, text, { reply_markup: keyboard });
    } catch (e) {
      console.warn('private welcome failed', e?.message);
    }
    return;
  }

  if (chat.type !== 'group' && chat.type !== 'supergroup') return;

  // Group upgraded to supergroup
  if (message.migrate_to_chat_id) {
    await migrateGroup(chat.id, message.migrate_to_chat_id);
    return;
  }

  if (Array.isArray(message.new_chat_members) && message.new_chat_members.length) {
    try {
      await ensureGroup(chat);
      await getSettingsCached(chat.id);
    } catch (e) {
      console.warn('settings load failed on join', e?.message);
      return;
    }
    for (const member of message.new_chat_members) {
      await handleMemberJoin(chat, member);
    }
    return;
  }

  if (message.left_chat_member) {
    await handleMemberLeave(chat, message.left_chat_member);
    return;
  }

  let settings;
  try {
    const cached = await cache.get(`gs:${chat.id}`);
    if (!cached) await ensureGroup(chat);
    settings = await getSettingsCached(chat.id);
  } catch (e) {
    console.warn('settings load failed', chat.id, e?.message);
    return;
  }

  // Lightweight daily message counter for dashboard stats
  try {
    await cache.incr(`mc:${chat.id}:${dayKey()}`, 1, { ttl: 172800 });
  } catch {}

  if (message.text?.startsWith('/')) {
    try {
      const handled = await handleCommand(message, settings);
      if (handled) return;
    } catch (e) {
      console.warn('command failed', e?.message);
    }
  }

  if (!message.from || message.from.is_bot) return;
  try {
    if (await isMessageFromAdmin(message)) return;
    await moderateMessage(message, settings);
  } catch (e) {
    console.warn('moderation failed', chat.id, e?.message || e);
  }
}
