import { cache } from 'sdk';
import { getSettingsCached } from '../lib/settings.js';
import { isMessageFromAdmin } from '../lib/telegram.js';
import { moderateMessage } from '../lib/moderation.js';

export default async function (message) {
  if (!message?.chat) return;
  const type = message.chat.type;
  if (type !== 'group' && type !== 'supergroup') return;
  if (!message.from || message.from.is_bot) return;
  try {
    const cached = await cache.get(`gs:${message.chat.id}`);
    if (!cached) return;
    const settings = await getSettingsCached(message.chat.id);
    if (await isMessageFromAdmin(message)) return;
    await moderateMessage(message, settings, { skipFlood: true });
  } catch (e) {
    console.warn('edited_message failed', e?.message || e);
  }
}
