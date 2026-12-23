import { db, sql } from 'sdk/db';

export default async function () {
  const now = Math.floor(Date.now() / 1000);
  const eventsCutoff = now - 30 * 86400;
  const warnsCutoff = now - 30 * 86400;
  const captchaCutoff = now - 2 * 86400;
  const e1 = await db.run(sql`DELETE FROM events WHERE created_at < ${eventsCutoff}`);
  const e2 = await db.run(sql`DELETE FROM warns WHERE created_at < ${warnsCutoff}`);
  const e3 = await db.run(sql`DELETE FROM captcha WHERE created_at < ${captchaCutoff}`);
  console.info('cleanup complete', {
    events: e1?.rowsAffected ?? 0,
    warns: e2?.rowsAffected ?? 0,
    captcha: e3?.rowsAffected ?? 0,
  });
}
