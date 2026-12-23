import { api, db } from 'sdk';
import { and, eq, desc } from 'sdk/db';
import { warns } from '../schema.js';
import { getBotMe, isMessageFromAdmin, isGroupAdminFast } from './telegram.js';
import {
  addWarn, clearWarns, removeLastWarn, muteMember, unmuteMember,
  kickMember, banMember, unbanMember, deleteMessage, deleteMessages,
} from './actions.js';
import { logEvent, notifyLogChannel } from './events.js';
import { sendHtml, buildGroupHelp, rulesText } from './ui.js';
import { displayName, userLink, escapeHtml, parseDuration } from './util.js';

const ADMIN_COMMANDS = new Set([
  'warn', 'warns', 'unwarn', 'clearwarns', 'mute', 'unmute', 'kick', 'ban', 'unban',
  'purge', 'pin', 'unpin',
]);

function humanDuration(seconds) {
  if (seconds >= 86400 && seconds % 86400 === 0) return `${seconds / 86400}d`;
  if (seconds >= 3600) return `${Math.round(seconds / 3600)}h`;
  if (seconds >= 60) return `${Math.round(seconds / 60)}m`;
  return `${seconds}s`;
}

export async function handleCommand(message, settings) {
  const text = (message.text || '').trim();
  if (!text.startsWith('/')) return false;
  const match = /^\/([A-Za-z0-9_]+)(?:@([A-Za-z0-9_]+))?(?:\s+([\s\S]*))?$/.exec(text);
  if (!match) return false;
  const cmd = match[1].toLowerCase();
  const mentionTarget = match[2];
  const args = (match[3] || '').trim();
  const known = new Set([
    'start', 'help', 'rules', 'id', 'panel', 'settings', ...ADMIN_COMMANDS,
  ]);
  if (!known.has(cmd)) return false;

  const me = await getBotMe();
  if (mentionTarget && me.username && mentionTarget.toLowerCase() !== me.username.toLowerCase()) return false;

  const chatId = message.chat.id;
  const chatTitle = message.chat.title || 'the group';
  const replyTarget = message.reply_to_message?.from;

  const reply = async (html, extra = {}) => sendHtml(chatId, html, extra);
  const cleanup = async () => {
    if (settings.deleteCommands) await deleteMessage(chatId, message.message_id);
  };

  if (cmd === 'help' || cmd === 'start') {
    const help = buildGroupHelp(me.username || 'sentinel_bot');
    await sendHtml(chatId, help.text, { reply_markup: help.keyboard });
    return true;
  }
  if (cmd === 'rules') {
    await reply(rulesText(settings));
    return true;
  }
  if (cmd === 'panel' || cmd === 'settings') {
    await sendHtml(
      chatId,
      `⚙️ <b>Sentinel Control Center</b>\n\nOpen me in a private chat to tune protections, welcome messages and more for <b>${escapeHtml(chatTitle)}</b>.`,
      { reply_markup: { inline_keyboard: [[{ text: `⚙️ Open @${me.username}`, url: `https://t.me/${me.username}?start=panel` }]] } },
    );
    return true;
  }
  if (cmd === 'id') {
    const lines = [`🪪 <b>Chat ID:</b> <code>${chatId}</code>`];
    if (message.from) lines.push(`<b>Your ID:</b> <code>${message.from.id}</code>`);
    if (replyTarget) lines.push(`<b>Replied user:</b> <code>${replyTarget.id}</code>`);
    if (message.message_thread_id) lines.push(`<b>Topic ID:</b> <code>${message.message_thread_id}</code>`);
    await reply(lines.join('\n'));
    return true;
  }

  const isAdmin = await isMessageFromAdmin(message);
  if (ADMIN_COMMANDS.has(cmd) && !isAdmin) {
    await reply('🛡️ Only group admins can use that command.');
    return true;
  }

  const resolveTarget = async () => {
    if (!replyTarget) return { error: 'Reply to the member you want to target.' };
    if (replyTarget.is_bot) return { error: "🤖 Bots don't need moderation." };
    if (replyTarget.id === message.from?.id) return { error: "That's you — nice try though. 🙂" };
    if (await isGroupAdminFast(chatId, replyTarget.id)) return { error: "🛡️ That member is an admin, so I can't moderate them." };
    return { target: replyTarget };
  };

  if (cmd === 'warn') {
    const { target, error } = await resolveTarget();
    if (error) { await reply(error); return true; }
    const reason = args || 'No reason provided';
    const res = await addWarn({ chatId, user: target, reason, adminId: message.from?.id, settings });
    let out = `⚠️ ${userLink(target)} has been warned <b>(${res.count}/${settings.warnLimit})</b>.\n<b>Reason:</b> ${escapeHtml(reason)}`;
    if (res.actionTaken) {
      const verb = res.actionTaken === 'mute' ? 'muted' : res.actionTaken === 'kick' ? 'removed' : 'banned';
      out += `\n\n🚨 Warning limit reached — member was automatically <b>${verb}</b>.`;
    }
    await reply(out);
    await notifyLogChannel(settings, `⚠️ <b>Warning</b>\n<b>Group:</b> ${escapeHtml(chatTitle)}\n<b>Member:</b> ${userLink(target)} (<code>${target.id}</code>)\n<b>Reason:</b> ${escapeHtml(reason)}${res.actionTaken ? `\n<b>Auto action:</b> ${res.actionTaken}` : ''}`);
    await cleanup();
    return true;
  }

  if (cmd === 'warns') {
    const target = replyTarget || message.from;
    if (!target) return true;
    const rows = await db.select().from(warns)
      .where(and(eq(warns.chatId, chatId), eq(warns.userId, target.id)))
      .orderBy(desc(warns.createdAt)).limit(10).all();
    if (!rows.length) {
      await reply(`✅ ${userLink(target)} has no active warnings.`);
      return true;
    }
    const lines = rows.map((w, i) => `${i + 1}. ${escapeHtml(w.reason || 'No reason')}`);
    await reply(`⚠️ <b>Warnings for ${escapeHtml(displayName(target))}: ${rows.length}/${settings.warnLimit}</b>\n\n${lines.join('\n')}`);
    return true;
  }

  if (cmd === 'unwarn') {
    if (!replyTarget) { await reply('Reply to the member whose warning you want to remove.'); return true; }
    const removed = await removeLastWarn(chatId, replyTarget.id);
    await reply(removed ? `✅ Removed one warning from ${userLink(replyTarget)}.` : `${userLink(replyTarget)} has no warnings to remove.`);
    await cleanup();
    return true;
  }

  if (cmd === 'clearwarns') {
    if (!replyTarget) { await reply('Reply to the member whose warnings you want to clear.'); return true; }
    await clearWarns(chatId, replyTarget.id);
    await reply(`🧹 Cleared all warnings for ${userLink(replyTarget)}.`);
    await cleanup();
    return true;
  }

  if (cmd === 'mute') {
    const { target, error } = await resolveTarget();
    if (error) { await reply(error); return true; }
    const seconds = parseDuration(args, 3600);
    const ok = await muteMember(chatId, target.id, seconds);
    if (!ok) { await reply("Couldn't mute them — make sure I'm an admin with permission to restrict members."); return true; }
    await reply(`🔇 ${userLink(target)} has been muted for <b>${humanDuration(seconds)}</b>.`);
    await logEvent(chatId, 'mute', { userId: target.id, userName: displayName(target), detail: args || 'Manual mute' });
    await notifyLogChannel(settings, `🔇 <b>Muted</b>\n<b>Group:</b> ${escapeHtml(chatTitle)}\n<b>Member:</b> ${userLink(target)} for ${humanDuration(seconds)}`);
    await cleanup();
    return true;
  }

  if (cmd === 'unmute') {
    if (!replyTarget) { await reply('Reply to the member you want to unmute.'); return true; }
    const ok = await unmuteMember(chatId, replyTarget.id);
    await reply(ok ? `🔊 ${userLink(replyTarget)} can chat again.` : "Couldn't unmute them — check my admin rights.");
    if (ok) await logEvent(chatId, 'unmute', { userId: replyTarget.id, userName: displayName(replyTarget), detail: 'Manual unmute' });
    await cleanup();
    return true;
  }

  if (cmd === 'kick' || cmd === 'ban') {
    const { target, error } = await resolveTarget();
    if (error) { await reply(error); return true; }
    const ok = cmd === 'kick' ? await kickMember(chatId, target.id) : await banMember(chatId, target.id);
    if (!ok) { await reply(`Couldn't ${cmd} them — check my admin rights.`); return true; }
    await reply(cmd === 'kick'
      ? `👟 ${userLink(target)} was removed from the group.`
      : `🚫 ${userLink(target)} was banned from the group.`);
    await logEvent(chatId, cmd, { userId: target.id, userName: displayName(target), detail: args || `Manual ${cmd}` });
    await notifyLogChannel(settings, `${cmd === 'kick' ? '👟' : '🚫'} <b>${cmd === 'kick' ? 'Kicked' : 'Banned'}</b>\n<b>Group:</b> ${escapeHtml(chatTitle)}\n<b>Member:</b> ${userLink(target)} (<code>${target.id}</code>)`);
    await cleanup();
    return true;
  }

  if (cmd === 'unban') {
    let userId = replyTarget?.id;
    if (!userId && /^-?\d+$/.test(args)) userId = Number(args);
    if (!userId) { await reply('Reply to the banned member or send their numeric user id: <code>/unban 123456789</code>'); return true; }
    const ok = await unbanMember(chatId, userId);
    await reply(ok ? `🔓 <code>${userId}</code> has been unbanned.` : "Couldn't unban that user — check my admin rights.");
    if (ok) await logEvent(chatId, 'unban', { userId, userName: replyTarget ? displayName(replyTarget) : String(userId), detail: 'Manual unban' });
    await cleanup();
    return true;
  }

  if (cmd === 'purge') {
    const requested = Number.parseInt(args, 10);
    const total = Math.min(Math.max(Number.isFinite(requested) ? requested : 10, 1), 100);
    const ids = [];
    for (let i = 0; i < total; i++) ids.push(message.message_id - i);
    await deleteMessages(chatId, ids.filter((id) => id > 0));
    return true;
  }

  if (cmd === 'pin') {
    const targetId = message.reply_to_message?.message_id;
    if (!targetId) { await reply('Reply to the message you want to pin.'); return true; }
    try {
      await api.pinChatMessage({ chat_id: chatId, message_id: targetId, disable_notification: true });
      await cleanup();
    } catch {
      await reply("Couldn't pin that message — check my admin rights.");
    }
    return true;
  }

  if (cmd === 'unpin') {
    try {
      const targetId = message.reply_to_message?.message_id;
      await api.unpinChatMessage(targetId ? { chat_id: chatId, message_id: targetId } : { chat_id: chatId });
      await cleanup();
    } catch {
      await reply("Couldn't unpin — check my admin rights.");
    }
    return true;
  }

  return false;
}
