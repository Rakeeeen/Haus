# Haus Worker

The one part of Haus that runs without Hamed's computer: Slack messages about tasks, the calendar blocks (every minute) and
the 9 a.m. late-task messages, and the watch's figures from Google Health (`src/health.js`: heart rate, steps and burn
every minute; sleep, resting rate, HRV, skin temperature and workouts every quarter hour; written only when something changed). Cloudflare's free plan;
nothing here costs money.

The app calls `POST /task` with the signed-in person's Firebase ID token after making or changing a task. The Worker reads
the task itself with the service account, so a caller can only announce a task they are on.

Messages go the way the team writes: a chat gets the day's date once ("Wed 23 Dec") and everything that day is a reply in its
thread. That is the updates channel, and the Haus app's chat with each person (their new and late tasks, naming them so that
Slack notifies them).

With Hamed's own token (`SLACK_USER_TOKEN`), the private messages that are his (a task he gave, and the late-task ones) go from
his account into his chat with the person, under the same date thread. A task a project's admin gave still comes from the app,
as does everything when the token is missing or refused.

## Setting it up, once

### 1. The Slack app (Hamed, about ten clicks)

1. Open <https://api.slack.com/apps> while signed in to Slack in the browser.
2. **Create New App** → **From scratch**. Name: `Haus`. Workspace: `rakeeen`. **Create App**.
3. In the left list: **OAuth & Permissions**.
4. Scroll to **Scopes** → **Bot Token Scopes** → **Add an OAuth Scope**, and add these four, one by one:
   `chat:write`, `users:read`, `users:read.email`, `im:write`.
5. Scroll up → **Install to Workspace** → **Allow**.
6. You now see **Bot User OAuth Token**, starting `xoxb-`. **Copy** it. Do not send it to anyone, Claude included.
7. In the left list: **App Home** → **Show Tabs** → switch **Messages Tab** on. Without it every private message is
   refused (`messages_tab_disabled` in the Worker's log), while the channel lines still go.
8. In Slack: make a channel `haus-updates`. In it type `/invite @Haus` and send.
9. Click the channel's name at the top → at the very bottom of the window is **Channel ID** (starts `C`). Copy it.

To have private messages come from Hamed's account: same page, **OAuth & Permissions** → **Scopes** → **User Token Scopes**
→ add `chat:write` and `im:write` → scroll up → **Reinstall to Workspace** → **Allow**. The **User OAuth Token** that now
shows, starting `xoxp-`, writes as him: copy it and give it to Cloudflare only, never to anyone, Claude included
(`npx wrangler secret put SLACK_USER_TOKEN`, step 3).

### 2. Signing in to Cloudflare (Hamed, one click)

In a terminal, in this folder:

```bash
npx wrangler login
```

A browser page opens: press **Allow**.

### 3. The secrets (Hamed types them; each command asks for the value, you paste and press Enter)

```bash
npx wrangler secret put SLACK_BOT_TOKEN
```
Paste the `xoxb-…` token.

```bash
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT < ../mcp/serviceAccountKey.json
```
Sends the key file the old bot used, now in `mcp/` (the calendar is already shared with it).

```bash
npx wrangler secret put CALENDAR_ID
```
The same value as `CALENDAR_ID` in `mcp/.bot-backup/.env` (open that file yourself and copy the line’s value).

```bash
npx wrangler secret put UPDATES_CHANNEL
```
The channel ID from step 1.9.

```bash
npx wrangler secret put OWNER_EMAIL
```
Your Slack e-mail.

```bash
npx wrangler secret put SLACK_EMAILS
```
For whoever's Slack e-mail differs from their Haus one, as `{"haus@address":"slack@address"}`.

### 4. Publish and connect

```bash
npx wrangler deploy
```

It prints the Worker's address (`https://haus-worker.<name>.workers.dev`). In GitHub → the repository → **Settings** →
**Secrets and variables** → **Actions** → **Variables** → **New repository variable**: name `VITE_WORKER_URL`, value the
address. The next push builds the site with it.

### 5. When it works

The old Mac bot is already gone. Once the calendar and a test task have gone through, `mcp/.bot-backup/` (the bot's old
settings and records) can be deleted.

## The watch (Google Health)

1. In [Google Cloud](https://console.cloud.google.com/auth/audience), project `haus-health` → **Audience** → **Publish app**.
   While it says "Testing", Google ends the sign-in after seven days.
2. In this folder run `node health-signin.mjs` and sign in (the "unverified app" warning is his own app: **Advanced** →
   continue). It hands three secrets to Cloudflare and keeps nothing.
3. `npx wrangler deploy`, once, so the running Worker has the code.


## Claude writing food and fasting (once)

The Worker takes these writes at `POST /food`, behind a key of its own; the MCP server offers the tools only where it has
the Worker's address and that key. One command sets both sides up and publishes the server (it makes the key, keeps it in
`mcp/food-key.txt`, and hands it to Cloudflare and Vercel):

```bash
node mcp/scripts/online.js
```


## Egypt's Hijri date

`GET /hijri` reads today's date from Dar al-Ifta's own site and hands the day of the month to the app (their date service
answers neither a browser nor Cloudflare; their pages do).
Nothing to set up beyond `npx wrangler deploy`; until then the app shows the calculated (Umm al-Qura) date.

