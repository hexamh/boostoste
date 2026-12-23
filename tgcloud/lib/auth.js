import { EndpointError } from 'sdk';
import { isChatAdminExact } from './telegram.js';

export function requireUser(ctx) {
  const user = ctx?.initData?.user;
  if (!user || !user.id) throw new EndpointError('Please open Sentinel from Telegram.', { code: 'UNAUTHORIZED' });
  return user;
}

export function parseChatId(input) {
  const n = Number(input?.chatId);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n === 0) {
    throw new EndpointError('Missing or invalid group id.', { code: 'INVALID_GROUP' });
  }
  return n;
}

export async function requireAdmin(chatId, userId) {
  const ok = await isChatAdminExact(chatId, userId);
  if (!ok) throw new EndpointError('Only group admins can manage this group.', { code: 'FORBIDDEN' });
}

export function parseId(input, key, label) {
  const n = Number(input?.[key]);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
    throw new EndpointError(`Invalid ${label}.`, { code: 'INVALID_INPUT' });
  }
  return n;
}
