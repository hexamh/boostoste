import { db } from 'sdk';
import { and, eq, inArray } from 'sdk/db';
import { groups, groupAdmins } from '../schema.js';
import { requireUser } from '../lib/auth.js';
import { getBotMe, isChatAdminExact, syncAdmins } from '../lib/telegram.js';

const FALLBACK_BOT = { id: 0, username: 'sentinel_bot', firstName: 'Sentinel', name: 'Sentinel' };

export default async function (input, ctx) {
  const user = requireUser(ctx);
  let bot = FALLBACK_BOT;
  try {
    bot = await getBotMe();
  } catch (e) {
    console.warn('getBotMe failed, using fallback bot info', e?.description || e?.message);
  }
  let adminRows = await db.select().from(groupAdmins)
    .where(and(eq(groupAdmins.userId, user.id), inArray(groupAdmins.role, ['creator', 'administrator'])))
    .all();
  let chatIds = adminRows.map((r) => r.chatId);
  let groupRows = [];
  if (chatIds.length) {
    groupRows = await db.select().from(groups)
      .where(and(inArray(groups.chatId, chatIds), eq(groups.active, true)))
      .all();
  }
  // Fallback when admin cache is missing (e.g. bot added long ago): verify live, bounded.
  if (!groupRows.length) {
    const allActive = await db.select().from(groups).where(eq(groups.active, true)).limit(20).all();
    const verified = [];
    for (const g of allActive) {
      if (await isChatAdminExact(g.chatId, user.id)) verified.push(g);
    }
    if (verified.length) {
      groupRows = verified;
      for (const g of verified) {
        try { await syncAdmins(g.chatId); } catch {}
      }
      adminRows = await db.select().from(groupAdmins)
        .where(and(eq(groupAdmins.userId, user.id), inArray(groupAdmins.role, ['creator', 'administrator'])))
        .all();
      chatIds = adminRows.map((r) => r.chatId);
    }
  }
  const roleMap = new Map(adminRows.map((r) => [r.chatId, r.role]));
  const list = groupRows
    .map((g) => ({
      chatId: g.chatId,
      title: g.title,
      username: g.username,
      type: g.type,
      memberCount: g.memberCount || 0,
      active: Boolean(g.active),
      botIsAdmin: Boolean(g.botIsAdmin),
      role: roleMap.get(g.chatId) || 'administrator',
    }))
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'creator' ? -1 : 1;
      return a.title.localeCompare(b.title);
    });

  return {
    user: {
      id: user.id,
      firstName: user.first_name || '',
      lastName: user.last_name || '',
      username: user.username || '',
    },
    bot: { id: bot.id, username: bot.username, name: bot.firstName || 'Sentinel' },
    groups: list,
  };
}
