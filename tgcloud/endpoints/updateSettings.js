import { EndpointError } from 'sdk';
import { requireUser, requireAdmin, parseChatId } from '../lib/auth.js';
import { updateSettings } from '../lib/settings.js';

export default async function (input, ctx) {
  const user = requireUser(ctx);
  const chatId = parseChatId(input);
  await requireAdmin(chatId, user.id);
  const patch = input?.patch;
  try {
    const settings = await updateSettings(chatId, patch);
    return { ok: true, settings };
  } catch (e) {
    if (e instanceof EndpointError) throw e;
    throw new EndpointError(e.message || 'Could not save settings.', { code: 'INVALID_INPUT' });
  }
}
