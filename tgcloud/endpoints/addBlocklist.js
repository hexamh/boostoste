import { db, EndpointError } from 'sdk';
import { eq, and } from 'sdk/db';
import { blacklist } from '../schema.js';
import { requireUser, requireAdmin, parseChatId } from '../lib/auth.js';
import { invalidateBlacklist } from '../lib/moderation.js';
import { ACTIONS } from '../lib/config.js';

export default async function (input, ctx) {
  const user = requireUser(ctx);
  const chatId = parseChatId(input);
  await requireAdmin(chatId, user.id);
  const pattern = String(input?.pattern ?? '').trim();
  const isRegex = Boolean(input?.isRegex);
  const action = input?.action ?? 'delete';
  if (!pattern || pattern.length > 120) {
    throw new EndpointError('Enter a word or pattern between 1 and 120 characters.', { code: 'INVALID_PATTERN' });
  }
  if (!ACTIONS.includes(action)) {
    throw new EndpointError('Invalid action.', { code: 'INVALID_ACTION' });
  }
  if (isRegex) {
    try { new RegExp(pattern, 'iu'); }
    catch { throw new EndpointError('That regular expression is not valid.', { code: 'INVALID_REGEX' }); }
  }
  const total = await db.$count(blacklist, eq(blacklist.chatId, chatId));
  if (total >= 120) {
    throw new EndpointError('Blocklist limit reached (120). Remove a few entries first.', { code: 'LIMIT_REACHED' });
  }
  const exists = await db.select({ id: blacklist.id }).from(blacklist)
    .where(and(eq(blacklist.chatId, chatId), eq(blacklist.pattern, pattern), eq(blacklist.isRegex, isRegex))).get();
  if (exists) {
    throw new EndpointError('That entry is already on the blocklist.', { code: 'DUPLICATE' });
  }
  const inserted = await db.insert(blacklist).values({ chatId, pattern, isRegex, action }).returning();
  const row = Array.isArray(inserted) ? inserted[0] : inserted;
  await invalidateBlacklist(chatId);
  return {
    item: { id: row.id, pattern: row.pattern, isRegex: Boolean(row.isRegex), action: row.action, createdAt: row.createdAt },
  };
}
