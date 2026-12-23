export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function stripHtml(value) {
  return String(value ?? '').replace(/<[^>]*>/g, '');
}

export function displayName(user) {
  if (!user) return 'Member';
  const full = [user.first_name, user.last_name].filter(Boolean).join(' ').trim();
  return full || user.username || user.title || 'Member';
}

export function userLink(user, fallback = 'Member') {
  if (!user) return escapeHtml(fallback);
  const id = user.id;
  const name = escapeHtml(displayName(user) || fallback);
  return id ? `<a href="tg://user?id=${id}">${name}</a>` : name;
}

export function fillTemplate(template, { user, chatTitle, count } = {}) {
  const name = user ? userLink(user) : 'friend';
  return String(template || '')
    .replaceAll('{name}', name)
    .replaceAll('{chat}', escapeHtml(chatTitle || 'the group'))
    .replaceAll('{count}', String(count ?? ''));
}

export function normalizeDomain(raw) {
  let value = String(raw ?? '').trim().toLowerCase();
  if (!value) return '';
  value = value.replace(/^https?:\/\//, '').replace(/^www\./, '');
  value = value.split('/')[0].split('?')[0].split('#')[0].split(':')[0];
  if (!value || !value.includes('.')) return '';
  if (!/^[a-z0-9.-]+$/.test(value)) return '';
  return value.replace(/\.+$/, '');
}

export function parseDuration(input, fallbackSeconds = 3600) {
  const raw = String(input ?? '').trim().toLowerCase();
  if (!raw) return fallbackSeconds;
  const match = /^(\d+)\s*([smhd]?)$/.exec(raw);
  if (!match) return fallbackSeconds;
  const n = Number(match[1]);
  if (!Number.isFinite(n) || n <= 0) return fallbackSeconds;
  const unit = match[2] || 'm';
  const mult = unit === 's' ? 1 : unit === 'm' ? 60 : unit === 'h' ? 3600 : 86400;
  return Math.min(Math.max(n * mult, 30), 30 * 86400);
}

export function dayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
