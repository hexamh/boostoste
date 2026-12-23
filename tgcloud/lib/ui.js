import { api } from 'sdk';
import { APP_URL, BOT_NAME, DEFAULT_WELCOME, DEFAULT_RULES } from './config.js';
import { escapeHtml, stripHtml, userLink, fillTemplate, displayName } from './util.js';

export async function sendHtml(chatId, text, extra = {}) {
  const base = { chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra };
  try {
    return await api.sendMessage(base);
  } catch (e) {
    if (e?.code === 400 && base.parse_mode) {
      try {
        const plain = { ...extra, chat_id: chatId, text: stripHtml(text), disable_web_page_preview: true };
        return await api.sendMessage(plain);
      } catch (e2) {
        console.warn('sendHtml fallback failed', chatId, e2?.description || e2?.message);
        return null;
      }
    }
    if (e?.code !== 403) console.warn('sendHtml failed', chatId, e?.description || e?.message);
    return null;
  }
}

export function welcomeText(settings, user, chatTitle, count) {
  const template = settings.welcomeText?.trim() || DEFAULT_WELCOME;
  return fillTemplate(template, { user, chatTitle, count });
}

export function goodbyeText(settings, user, chatTitle) {
  return fillTemplate(settings.goodbyeText || '', { user, chatTitle });
}

export function rulesText(settings) {
  const text = settings.rulesText?.trim() || DEFAULT_RULES;
  return `📜 <b>Group Rules</b>\n\n${text}`;
}

export function captchaMessage(chatTitle, user, a, b, timeout) {
  const name = userLink(user, 'friend');
  const text =
    `🛡️ <b>One quick check before you chat</b>\n\n` +
    `Welcome to <b>${escapeHtml(chatTitle || 'the group')}</b>, ${name}!\n` +
    `To keep this community human and spam-free, solve the little puzzle below.\n\n` +
    `<b>What is ${a} + ${b}?</b>\n` +
    `<i>You have ${timeout}s — tap the right answer.</i>`;
  return text;
}

export function captchaKeyboard(captchaId, options) {
  const buttons = options.map((value) => ({
    text: String(value),
    callback_data: `cap:${captchaId}:${value}`,
  }));
  const rows = [];
  for (let i = 0; i < buttons.length; i += 2) rows.push(buttons.slice(i, i + 2));
  return { inline_keyboard: rows };
}

export function buildPrivateWelcome(user, botUsername) {
  const name = escapeHtml(displayName(user));
  const text =
    `👋 <b>Hey ${name}, I'm ${BOT_NAME}.</b>\n\n` +
    `I keep Telegram groups calm, clean and safe — automatically.\n\n` +
    `🛡️ <b>Anti-flood & raid control</b>\n` +
    `🔗 <b>Link, forward & media guard</b>\n` +
    `🧩 <b>Word blocklist with smart actions</b>\n` +
    `✅ <b>Friendly math captcha for new members</b>\n` +
    `👋 <b>Beautiful welcome, goodbye & rules</b>\n` +
    `⚠️ <b>Warnings, mute, kick & ban — all in one tap</b>\n\n` +
    `Open your <b>Control Center</b> below to tune everything for each group.`;
  const keyboard = {
    inline_keyboard: [
      [{ text: '✨ Open Control Center', web_app: { url: APP_URL } }],
      [{ text: '➕ Add Sentinel to a group', url: `https://t.me/${botUsername}?startgroup=true` }],
    ],
  };
  return { text, keyboard };
}

export function buildGroupHelp(botUsername) {
  const text =
    `🛡️ <b>${BOT_NAME} — group controls</b>\n\n` +
    `<b>Moderation</b>\n` +
    `/warn <i>(reply)</i> — warn a member\n` +
    `/warns <i>(reply)</i> — see active warnings\n` +
    `/unwarn <i>(reply)</i> — remove a warning\n` +
    `/mute [10m|1h|1d] <i>(reply)</i> — mute a member\n` +
    `/unmute <i>(reply)</i> — restore a member\n` +
    `/kick <i>(reply)</i> — remove from group\n` +
    `/ban <i>(reply)</i> · /unban <i>(reply or id)</i>\n` +
    `/purge [count] — clear recent messages\n` +
    `/pin · /unpin <i>(reply)</i>\n\n` +
    `<b>Info</b>\n` +
    `/rules — show group rules\n` +
    `/id — show chat & user ids\n\n` +
    `⚙️ Open <b>@${escapeHtml(botUsername)}</b> in private chat to launch the Control Center and customize everything.`;
  return {
    text,
    keyboard: {
      inline_keyboard: [[{ text: '⚙️ Open @' + botUsername, url: `https://t.me/${botUsername}` }]],
    },
  };
}

export function buildIntro(botUsername) {
  const text =
    `🛡️ <b>${BOT_NAME} is here!</b>\n\n` +
    `Thank you for adding me to protect this group.\n\n` +
    `✅ <b>Tip:</b> promote me to admin so I can delete spam, mute flooders and verify new members.\n` +
    `⚙️ Open <b>@${escapeHtml(botUsername)}</b> in private chat to open the Control Center and tune every rule.`;
  return {
    text,
    keyboard: {
      inline_keyboard: [[{ text: '⚙️ Open Control Center', url: `https://t.me/${botUsername}?start=panel` }]],
    },
  };
}

export function formatActionLabel(action) {
  const labels = { delete: 'deleted', warn: 'warned', mute: 'muted', kick: 'kicked', ban: 'banned' };
  return labels[action] || action;
}
