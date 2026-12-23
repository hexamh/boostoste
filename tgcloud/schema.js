import { table, integer, text, boolean, json, index, uniqueIndex, sql } from 'sdk/db';

export const groups = table('groups', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chatId: integer('chat_id').notNull().unique(),
  title: text('title').notNull().default('Group'),
  username: text('username'),
  type: text('type').default('supergroup'),
  memberCount: integer('member_count').default(0),
  active: boolean('active').default(true),
  botIsAdmin: boolean('bot_is_admin').default(false),
  addedBy: integer('added_by'),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
}, (t) => ({
  activeIdx: index('idx_groups_active').on(t.active),
}));

export const settings = table('settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chatId: integer('chat_id').notNull().unique(),
  antiSpam: boolean('anti_spam').default(true),
  floodLimit: integer('flood_limit').default(6),
  floodWindow: integer('flood_window').default(10),
  floodAction: text('flood_action').default('mute'),
  floodMuteSeconds: integer('flood_mute_seconds').default(300),
  blockLinks: boolean('block_links').default(true),
  blockForwards: boolean('block_forwards').default(false),
  blockStickers: boolean('block_stickers').default(false),
  blockGifs: boolean('block_gifs').default(false),
  blockDocuments: boolean('block_documents').default(false),
  allowedDomains: json('allowed_domains').default([]),
  captchaEnabled: boolean('captcha_enabled').default(false),
  captchaTimeout: integer('captcha_timeout').default(120),
  welcomeEnabled: boolean('welcome_enabled').default(true),
  welcomeText: text('welcome_text').default('👋 Welcome, {name}, to <b>{chat}</b>!\n\nPlease read the rules and enjoy your stay. 🌿'),
  goodbyeEnabled: boolean('goodbye_enabled').default(false),
  goodbyeText: text('goodbye_text').default('👋 {name} has left the chat. Take care!'),
  rulesText: text('rules_text').default('1. Be kind and respectful.\n2. No spam, links or advertising.\n3. Keep conversations on topic.'),
  warnLimit: integer('warn_limit').default(3),
  warnAction: text('warn_action').default('kick'),
  warnMuteSeconds: integer('warn_mute_seconds').default(3600),
  logChannelId: integer('log_channel_id'),
  deleteCommands: boolean('delete_commands').default(true),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
});

export const blacklist = table('blacklist', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chatId: integer('chat_id').notNull(),
  pattern: text('pattern').notNull(),
  isRegex: boolean('is_regex').default(false),
  action: text('action').default('delete'),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
}, (t) => ({
  chatIdx: index('idx_blacklist_chat').on(t.chatId),
}));

export const warns = table('warns', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chatId: integer('chat_id').notNull(),
  userId: integer('user_id').notNull(),
  userName: text('user_name').default('Member'),
  reason: text('reason').default('No reason provided'),
  adminId: integer('admin_id'),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
}, (t) => ({
  chatUserIdx: index('idx_warns_chat_user').on(t.chatId, t.userId),
  chatIdx: index('idx_warns_chat').on(t.chatId),
}));

export const events = table('events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chatId: integer('chat_id').notNull(),
  type: text('type').notNull(),
  userId: integer('user_id'),
  userName: text('user_name'),
  detail: text('detail'),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
}, (t) => ({
  chatTimeIdx: index('idx_events_chat_time').on(t.chatId, t.createdAt),
  timeIdx: index('idx_events_time').on(t.createdAt),
}));

export const captcha = table('captcha', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chatId: integer('chat_id').notNull(),
  userId: integer('user_id').notNull(),
  userName: text('user_name').default('Member'),
  answer: text('answer').notNull(),
  messageId: integer('message_id'),
  status: text('status').default('pending'),
  createdAt: integer('created_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
  expiresAt: integer('expires_at', { mode: 'timestamp' }),
}, (t) => ({
  chatUserIdx: index('idx_captcha_chat_user').on(t.chatId, t.userId),
  createdIdx: index('idx_captcha_created').on(t.createdAt),
}));

export const groupAdmins = table('group_admins', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  chatId: integer('chat_id').notNull(),
  userId: integer('user_id').notNull(),
  name: text('name').default('Admin'),
  username: text('username'),
  role: text('role').default('administrator'),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).default(sql`(unixepoch())`),
}, (t) => ({
  uniqueAdmin: uniqueIndex('uidx_group_admins').on(t.chatId, t.userId),
  userIdx: index('idx_group_admins_user').on(t.userId),
}));
