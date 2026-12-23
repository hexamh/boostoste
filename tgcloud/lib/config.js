export const APP_URL = 'https://app8782857510.tgcloud.ai/';
export const BOT_NAME = 'Sentinel';

export const DEFAULT_WELCOME = '👋 Welcome, {name}, to <b>{chat}</b>!\n\nPlease read the rules and enjoy your stay. 🌿';
export const DEFAULT_GOODBYE = '👋 {name} has left the chat. Take care!';
export const DEFAULT_RULES = '1. Be kind and respectful.\n2. No spam, links or advertising.\n3. Keep conversations on topic.';

export const DEFAULT_SETTINGS = {
  antiSpam: true,
  floodLimit: 6,
  floodWindow: 10,
  floodAction: 'mute',
  floodMuteSeconds: 300,
  blockLinks: true,
  blockForwards: false,
  blockStickers: false,
  blockGifs: false,
  blockDocuments: false,
  allowedDomains: [],
  captchaEnabled: false,
  captchaTimeout: 120,
  welcomeEnabled: true,
  welcomeText: DEFAULT_WELCOME,
  goodbyeEnabled: false,
  goodbyeText: DEFAULT_GOODBYE,
  rulesText: DEFAULT_RULES,
  warnLimit: 3,
  warnAction: 'kick',
  warnMuteSeconds: 3600,
  logChannelId: null,
  deleteCommands: true,
};

export const ACTIONS = ['delete', 'warn', 'mute', 'kick', 'ban'];
export const WARN_ACTIONS = ['mute', 'kick', 'ban'];
export const FLOOD_ACTIONS = ['warn', 'mute', 'kick', 'ban'];

export const FULL_PERMISSIONS = {
  can_send_messages: true,
  can_send_audios: true,
  can_send_documents: true,
  can_send_photos: true,
  can_send_videos: true,
  can_send_video_notes: true,
  can_send_voice_notes: true,
  can_send_polls: true,
  can_send_other_messages: true,
  can_add_web_page_previews: true,
  can_change_info: false,
  can_invite_users: true,
  can_pin_messages: false,
  can_manage_topics: false,
};

export const MUTED_PERMISSIONS = Object.fromEntries(
  Object.keys(FULL_PERMISSIONS).map((k) => [k, false]),
);
