import { api } from 'sdk';
import { db } from 'sdk';
import { events } from '../schema.js';

export async function logEvent(chatId, type, data = {}) {
  try {
    await db.insert(events).values({
      chatId,
      type,
      userId: data.userId ?? null,
      userName: data.userName ? String(data.userName).slice(0, 120) : null,
      detail: data.detail ? String(data.detail).slice(0, 500) : null,
    }).run();
  } catch (e) {
    console.warn('logEvent failed', e?.message);
  }
}

export async function notifyLogChannel(settings, text) {
  const channelId = settings?.logChannelId;
  if (!channelId) return;
  try {
    await api.sendMessage({
      chat_id: channelId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
  } catch (e) {
    if (e?.code !== 403) console.warn('log channel failed', channelId, e?.description || e?.message);
  }
}
