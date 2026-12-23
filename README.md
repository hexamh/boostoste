# Sentinel — Telegram Group Control Center

Sentinel is a premium Telegram group-management bot with a polished Mini App
Control Center. It runs on Telegram's serverless platform (`tgcloud`): backend
modules live in `tgcloud/`, the Mini App front-end lives in `src/` and builds
to `dist/`.

## Features

- **Anti-flood** — message-rate limiting with warn / mute / kick / ban outcomes
- **Link & forward guard** — allow-list of domains, optional forward blocking
- **Media guard** — optionally block stickers, GIFs and documents
- **Word & pattern blocklist** — plain words/phrases or regular expressions, each
  with its own action (delete, warn, mute, kick, ban)
- **Human check (captcha)** — friendly math challenge with inline buttons and
  automatic removal on timeout
- **Welcome / goodbye / rules** — HTML templates with `{name}`, `{chat}`,
  `{count}` variables and a live chat preview in the Mini App
- **Warnings & escalation** — automatic mute/kick/ban after N warnings
- **Moderation commands** — `/warn`, `/warns`, `/unwarn`, `/clearwarns`,
  `/mute`, `/unmute`, `/kick`, `/ban`, `/unban`, `/purge`, `/pin`, `/unpin`,
  `/rules`, `/id`, `/help`
- **Log channel** — mirror every action into a private channel
- **Mini App Control Center** — dashboard with protection score, quick toggles,
  settings editors, blocklist manager, warnings, activity timeline and admins

## Layout

| Path | Purpose |
|---|---|
| `tgcloud/schema.js` | Database tables (`groups`, `settings`, `blacklist`, `warns`, `events`, `captcha`, `group_admins`) |
| `tgcloud/lib/` | Shared backend modules (settings, moderation, actions, onboarding, commands, UI) |
| `tgcloud/handlers/` | Bot update handlers (`message`, `edited_message`, `callback_query`, `my_chat_member`, `chat_member`) |
| `tgcloud/endpoints/` | Mini App API (`getBootstrap`, `getGroup`, `updateSettings`, `addBlocklist`, `removeBlocklist`, `removeWarn`, `clearWarns`) |
| `tgcloud/tasks/` | Background tasks (`captchaTimeout`, `cleanup`) |
| `src/` | React + TypeScript Mini App front-end |
| `dist/` | Built Mini App static bundle (deployed to `https://app8782857510.tgcloud.ai/`) |

## Development

```bash
npm install
npm run dev      # local Vite dev server (opens in demo mode outside Telegram)
npm run build    # type-check + production build into dist/
npm run lint     # oxlint
```

Open `http://localhost:5173/?demo=1` to explore the Control Center with rich
sample data. Inside Telegram the Mini App automatically calls the real endpoints
via `Telegram.WebApp.Serverless.call`.

## Deploy

```bash
npm run build            # build the Mini App into dist/
npx tgcloud push         # deploy modules, schedules and static site
npx tgcloud migrate      # apply schema changes (only when schema.js changed)
npx tgcloud status       # verify working tree / static / tasks
npx tgcloud tasks        # inspect the queue and schedules
```

The scheduled task `nightly-cleanup` runs `tasks/cleanup` daily at 03:00 UTC to
prune events, warns and captcha rows older than their retention windows.

## Bot setup

1. Open a chat with the bot on Telegram and send `/start`.
2. Tap **Add Sentinel to a group** (or use `https://t.me/<bot>?startgroup=true`).
3. Promote Sentinel to admin so it can delete, restrict and verify members.
4. Open the **Control Center** in private chat to configure each group.
