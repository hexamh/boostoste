import { db, EndpointError } from 'sdk';
import { eq, and } from 'sdk/db';
import { blacklist } from '../schema.js';
import { requireUser, requireAdmin, parseChatId, parseId } from '../lib/auth.js';
import { invalidateBlacklist } from '../lib/moderation.js';

export default async function (input, ctx) {
  const user = requireUser(ctx);
  const chatId = parseChatId(input);
  await requireAdmin(chatId, user.id);
  const id = parseId(input, 'id', 'blocklist entry');
  const result = await db.delete(blacklist).where(and(eq(blacklist.id, id), eq(blacklist.chatId, chatId))).run();
  if (!result?.rowsAffected) throw new EndpointError('Entry not found.', { code: 'NOT_FOUND' });
  await invalidateBlacklist(chatId);
  return { ok: true };
}
