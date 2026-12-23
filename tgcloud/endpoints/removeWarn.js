import { db } from 'sdk';
import { eq, and } from 'sdk/db';
import { warns } from '../schema.js';
import { requireUser, requireAdmin, parseChatId, parseId } from '../lib/auth.js';

export default async function (input, ctx) {
  const user = requireUser(ctx);
  const chatId = parseChatId(input);
  await requireAdmin(chatId, user.id);
  const id = parseId(input, 'warnId', 'warning');
  await db.delete(warns).where(and(eq(warns.id, id), eq(warns.chatId, chatId))).run();
  return { ok: true };
}
