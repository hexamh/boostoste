import { api, cache, db, EndpointError } from 'sdk';
import { and, eq, gte, desc, sql } from 'sdk/db';
import { groups, blacklist, warns, events, groupAdmins } from '../schema.js';
import { requireUser, requireAdmin, parseChatId } from '../lib/auth.js';
import { ensureGroup, getSettings, normalizeSettings } from '../lib/settings.js';
import { getBotMe, syncAdmins } from '../lib/telegram.js';
import { dayKey } from '../lib/util.js';

const SPAM_TYPES = ['spam_deleted', 'blocklist', 'link', 'flood'];
const ACTION_TYPES = ['warn', 'mute', 'kick', 'ban', 'spam_deleted', 'blocklist', 'link', 'flood', 'unmute', 'unban'];
const sumTypes = (byType, types) => types.reduce((sum, t) => sum + (byType[t] || 0), 0);

export default async function (input, ctx) {
  const user = requireUser(ctx);
  const chatId = parseChatId(input);
  await requireAdmin(chatId, user.id);

  let group = await db.select().from(groups).where(eq(groups.chatId, chatId)).get();
  if (!group) {
    try {
      const chat = await api.getChat({ chat_id: chatId });
      group = await ensureGroup(chat, user.id);
    } catch {
      throw new EndpointError('Group not found. Add Sentinel to this group first.', { code: 'NOT_FOUND' });
    }
  }

  // Refresh member count and bot admin status (best-effort)
  try {
    const [memberCount, me] = await Promise.all([
      api.getChatMemberCount({ chat_id: chatId }).catch(() => null),
      getBotMe(),
    ]);
    const botMember = await api.getChatMember({ chat_id: chatId, user_id: me.id }).catch(() => null);
    const botIsAdmin = botMember ? (botMember.status === 'administrator' || botMember.status === 'creator') : group.botIsAdmin;
    const patch = { updatedAt: new Date() };
    if (typeof memberCount === 'number') patch.memberCount = memberCount;
    if (Boolean(botIsAdmin) !== Boolean(group.botIsAdmin)) patch.botIsAdmin = botIsAdmin;
    await db.update(groups).set(patch).where(eq(groups.id, group.id)).run();
    group = { ...group, ...patch };
  } catch {}

  const settingsObj = normalizeSettings(await getSettings(chatId));
  const blacklistRows = await db.select().from(blacklist)
    .where(eq(blacklist.chatId, chatId)).orderBy(desc(blacklist.createdAt)).limit(120).all();

  const sinceSec = Math.floor(Date.now() / 1000) - 86400;
  const [grouped, recentEvents, warnRows, warnCount] = await Promise.all([
    db.select({ type: events.type, n: sql`count(*)` }).from(events)
      .where(and(eq(events.chatId, chatId), gte(events.createdAt, sinceSec)))
      .groupBy(events.type).all(),
    db.select().from(events).where(eq(events.chatId, chatId))
      .orderBy(desc(events.createdAt), desc(events.id)).limit(40).all(),
    db.select().from(warns).where(eq(warns.chatId, chatId))
      .orderBy(desc(warns.createdAt)).limit(80).all(),
    db.$count(warns, eq(warns.chatId, chatId)),
  ]);

  const byType = Object.fromEntries(grouped.map((r) => [r.type, Number(r.n) || 0]));
  let adminRows = await db.select().from(groupAdmins).where(eq(groupAdmins.chatId, chatId)).all();
  if (!adminRows.length) {
    await syncAdmins(chatId);
    adminRows = await db.select().from(groupAdmins).where(eq(groupAdmins.chatId, chatId)).all();
  }
  adminRows.sort((a, b) => {
    if (a.role !== b.role) return a.role === 'creator' ? -1 : 1;
    return String(a.name).localeCompare(String(b.name));
  });

  let messagesToday = 0;
  try { messagesToday = Number(await cache.get(`mc:${chatId}:${dayKey()}`)) || 0; } catch {}

  return {
    group: {
      chatId: group.chatId,
      title: group.title,
      username: group.username,
      type: group.type,
      memberCount: group.memberCount || 0,
      active: Boolean(group.active),
      botIsAdmin: Boolean(group.botIsAdmin),
    },
    settings: settingsObj,
    blacklist: blacklistRows.map((r) => ({
      id: r.id, pattern: r.pattern, isRegex: Boolean(r.isRegex), action: r.action, createdAt: r.createdAt,
    })),
    stats: {
      members: group.memberCount || 0,
      actions24h: sumTypes(byType, ACTION_TYPES),
      spamBlocked24h: sumTypes(byType, SPAM_TYPES),
      joins24h: byType.join || 0,
      captchaPass24h: byType.captcha_pass || 0,
      warnings: warnCount,
      messagesToday,
    },
    events: recentEvents.map((e) => ({
      id: e.id, type: e.type, userId: e.userId, userName: e.userName, detail: e.detail, createdAt: e.createdAt,
    })),
    warns: warnRows.map((w) => ({
      id: w.id, userId: w.userId, userName: w.userName, reason: w.reason, adminId: w.adminId, createdAt: w.createdAt,
    })),
    admins: adminRows.map((a) => ({
      userId: a.userId, name: a.name, username: a.username, role: a.role,
    })),
  };
}
