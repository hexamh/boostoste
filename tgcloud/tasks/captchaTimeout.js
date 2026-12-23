import { db } from 'sdk';
import { eq } from 'sdk/db';
import { captcha } from '../schema.js';
import { expireCaptcha } from '../lib/onboarding.js';

export default async function (input) {
  const id = Number(input?.captchaId);
  if (!Number.isFinite(id)) return;
  const row = await db.select().from(captcha).where(eq(captcha.id, id)).get();
  if (!row || row.status !== 'pending') return;
  await expireCaptcha(row);
}
