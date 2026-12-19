# 📱 Telegram Integration — Complete Setup & Testing Guide

---

## SECTION 1 — Create Your Telegram Bot (5 minutes)

**Step 1.1** — Open Telegram on your phone or desktop.

**Step 1.2** — Search for `@BotFather` (the official blue-tick bot from Telegram).

**Step 1.3** — Send: `/newbot`

**Step 1.4** — BotFather asks: *"What's the name of your bot?"*
Type a friendly name: `SadhnaApp`

**Step 1.5** — BotFather asks: *"What username should your bot have?"*
Type a unique username ending in `bot`: `SadhnaAppNotifyBot` (or any available name)

**Step 1.6** — BotFather replies with your **Bot Token**:
```
Done! Use this token to access the HTTP API:
7123456789:AAF-xyzxyzxyz-your-token-here
```
**Copy and save this token. Never share it publicly.**

---

## SECTION 2 — Get Your Personal Chat ID

Your Chat ID is needed so the app can send test messages directly to you (admin).

**Method 1 — Using @userinfobot (easiest)**
1. Open Telegram → Search `@userinfobot`
2. Send any message or `/start`
3. It replies with: `Id: 123456789`
4. That number is your Chat ID

**Method 2 — Using your bot**
1. Send `/start` to your newly created bot
2. Open in browser:
   `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates`
3. Look for `"chat":{"id":123456789}` in the response
4. That number is your Chat ID

---

## SECTION 3 — Configure .env.local

Open `D:\Project\SadhnaApp\sadhnaapp\.env.local` and update:

```env
TELEGRAM_BOT_TOKEN=7123456789:AAF-your-actual-token-here
TELEGRAM_ADMIN_CHAT_ID=123456789
NEXT_PUBLIC_BOT_USERNAME=SadhnaAppNotifyBot
```

**Stop and restart the dev server:**
```bash
# Ctrl+C to stop
npm run dev
```

> ⚠️ Next.js reads `.env.local` ONLY at startup. Changes require a restart.

---

## SECTION 4 — Verify Bot is Working (Local Test — No Webhook Needed)

You can test Telegram messages locally without setting up a webhook.
Outgoing messages (reminders, reports) work from localhost.
Only the account-linking feature (incoming /start) requires a webhook + HTTPS.

**Step 4.1** — Log in as Admin → go to `/admin/telegram`

**Step 4.2** — Look at the **Bot Status** section. You should see:
```
Bot Token    ✅ SadhnaApp (@SadhnaAppNotifyBot)
Admin Chat ID ✅ Configured
Webhook       ❌ Not registered yet  ← OK for local testing
App URL       ⚠️ http://localhost:3000  ← OK for local testing
```

**Step 4.3** — Click **"Send to Admin (me)"** under Test Message.

**Step 4.4** — Check your Telegram. You should receive:
```
🕉️ SadhnaApp Bot Connected!
✅ Your Telegram is working correctly.
🤖 Bot: SadhnaApp
...
```

If you receive this → **Bot is working. ✅**

---

## SECTION 5 — Testing Scenarios (Instant Tests)

All tests are at `/admin/telegram`. No waiting for cron. Click and get instant results.

---

### TEST 1: Test Message to Admin

**What it tests:** Bot token is valid, admin chat ID is correct, outgoing messages work.

1. Go to `/admin/telegram`
2. Click **"Send to Admin (me)"**
3. Check Telegram on your phone/desktop
4. ✅ Expected: Receive "SadhnaApp Bot Connected!" message

---

### TEST 2: Test Message to a Specific User

**What it tests:** User's Telegram is linked, messages reach them.

**Prerequisites:** The user must have clicked "Link Telegram" on their dashboard.
*(Note: This requires webhook registration on HTTPS. See Section 7 for account linking.)*

1. Select the user from the dropdown
2. Click **"Send to Selected User"**
3. ✅ Expected: That user receives the test message
4. ❌ If error "User has not linked Telegram" → they need to complete account linking

---

### TEST 3: Daily Reminder — Single User

**What it tests:** Reminder message format, delivery to one user.

1. Select a user from the dropdown
2. Click **"Remind Selected User"**
3. ✅ Expected: That user receives:
   ```
   🔔 Hare Krishna [Name]!
   You haven't filled today's Sadhana yet. 📿
   Fill Sadhana Now → [link]
   ```

---

### TEST 4: Daily Reminder — All Users

**What it tests:** Bulk sending, skip logic (users who already filled are skipped).

1. Click **"Remind All (not filled today)"**
2. Watch the Activity Log below — it shows sent/skipped/failed counts
3. ✅ Expected response:
   ```
   ✅ Reminders sent: 3 sent, 1 already filled, 0 failed
   ```

**To test the skip logic:**
- Have one user fill their Sadhana for today
- Run "Remind All" again
- That user should be in the "skipped" count

---

### TEST 5: Sadhana Report — Preview to Admin (Best for Testing)

**What it tests:** Report format, that logs are being fetched correctly.

1. Select a user from the dropdown
2. Set **Report Period = 1 day** (for quick test with today's data)
3. Click **"Send User Report → My Telegram"**
4. ✅ Expected: YOU (admin) receive the report on Telegram:
   ```
   🕉️ 7-Day Sadhana Report
   👤 Raju (@raju)
   📅 19 Dec – 19 Dec
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   📅 Fri, 19 Dec
     ⏰ 4:00–4:30 AM  📿 16 Rounds
     📖 30 Mins  🎧 15 Mins
     😴 No Sleep  🛕 Temple Seva
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   ✅ Days Filled: 1/1 (100%)
   [██████████]
   🙏 Hare Krishna!
   ```

**If the user has no logs yet:**
- The report will say "No entries this week" — that's correct
- Have Raju fill the Sadhana form first, then test again

---

### TEST 6: Sadhana Report → Counsellor

**What it tests:** End-to-end report delivery to actual counsellors.

**Prerequisites:** Counsellor must have Telegram linked.

1. Select a user (e.g., Raju)
2. Set Report Period = 7 days
3. Click **"Send User Report → Counsellors"**
4. ✅ Mahendra (Raju's counsellor) receives the report on Telegram

---

### TEST 7: Full Weekly Run — All Reports

**What it tests:** The exact same logic that runs every Sunday automatically.

1. Set Report Period = 7 days
2. Click **"Send All Reports → All Counsellors"**
3. ✅ Every approved user's report goes to their counsellors
4. Activity Log shows: `✅ 4 reports sent for 2 users (Dec 13 to Dec 19)`

---

## SECTION 6 — Setting Up Automatic Cron Jobs (Vercel)

Once deployed to Vercel, the cron jobs run automatically.

### How it works
The `vercel.json` file defines:
```json
{
  "crons": [
    { "path": "/api/cron/daily-reminder", "schedule": "30 15 * * *" },
    { "path": "/api/cron/weekly-report",  "schedule": "30 14 * * 0" }
  ]
}
```

| Job | Schedule | IST Time |
|-----|----------|----------|
| Daily Reminder | `30 15 * * *` | 9:00 PM every day |
| Weekly Report | `30 14 * * 0` | 8:00 PM every Sunday |

Vercel calls these endpoints automatically with the `Authorization: Bearer <CRON_SECRET>` header.

### Change the schedule (optional)

To change the reminder time, edit `vercel.json`:

```json
{ "path": "/api/cron/daily-reminder", "schedule": "0 14 * * *" }
```
`0 14 * * *` = 7:30 PM IST (14:00 UTC)

Cron syntax: `minute hour day month weekday` (all in UTC)
IST = UTC + 5:30, so IST 9 PM = UTC 15:30 = `30 15 * * *`

### After changing vercel.json

Commit and push to GitHub → Vercel redeploys → new cron schedule is active.

---

## SECTION 7 — Account Linking (Users Link Their Telegram)

This is how users connect their Telegram to receive reminders.

### How it works
1. User clicks **"Link Telegram"** on their `/dashboard`
2. Opens: `https://t.me/YOUR_BOT?start=USER_ID`
3. User clicks **Start** in Telegram
4. Your bot receives a `/start USER_ID` message via webhook
5. The app saves their `telegram_chat_id` to the database

### Webhook requirement
The webhook only works on **HTTPS** (Telegram's requirement).
On `localhost`, the "Link Telegram" button opens the bot but no chat_id is saved.

### Setting up the webhook (after Vercel deploy)

**Method 1 — From the Admin Panel (easiest)**
1. Deploy to Vercel
2. Go to `/admin/telegram`
3. The webhook URL is auto-filled with your Vercel URL
4. Click **"Register"**
5. Status shows: `✅ https://your-app.vercel.app/api/telegram/connect`

**Method 2 — Browser URL (one-time)**
Open this URL in your browser (replace with your values):
```
https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://your-app.vercel.app/api/telegram/connect
```
Expected response: `{"ok":true,"result":true,"description":"Webhook was set"}`

### Testing account linking (after webhook is set)
1. Log in as Raju → go to `/dashboard`
2. Click **"Link Telegram"** banner
3. Telegram opens the bot
4. Click **Start**
5. Raju receives: *"Your Telegram has been linked successfully!"*
6. In Supabase, check: `SELECT telegram_chat_id FROM users WHERE username = 'raju';`
   — should show a numeric value
7. The "Link Telegram" banner disappears from Raju's dashboard

---

## SECTION 8 — Manually Set a User's Telegram Chat ID (Without Webhook)

If a user knows their chat ID (from @userinfobot), you can set it directly in Supabase:

```sql
UPDATE users
SET telegram_chat_id = 987654321  -- replace with actual chat ID
WHERE username = 'raju';
```

This lets you test reminders/reports for that user even before the webhook is set up.

**How the user gets their chat ID:**
1. Tell them: Open Telegram → search `@userinfobot` → send any message
2. They receive: `Id: 987654321`
3. They send that number to you
4. You paste it in the SQL above

---

## SECTION 9 — Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| "Bot token invalid" in status | Wrong token in .env.local | Re-copy from @BotFather, restart server |
| "TELEGRAM_ADMIN_CHAT_ID not set" | Not added to .env.local | Add it, restart server |
| "chat not found" error | Wrong chat ID or user never started the bot | User must send /start to the bot first |
| "User has not linked Telegram" | User's telegram_chat_id is null | Set it via SQL (Section 8) or webhook (Section 7) |
| Webhook shows "Not set" | Never registered | Use Method 1 or 2 in Section 7 |
| Webhook set but messages not received | App URL changed (redeploy) | Re-register webhook with new URL |
| Test message sent but not received | Blocked the bot | User needs to unblock the bot in Telegram |
| Report shows no entries | User has no logs in that period | Have user fill Sadhana first, then test |
| Cron not firing on Vercel | vercel.json not committed | Commit and redeploy |

---

## SECTION 10 — Quick Reference

```
Test outgoing messages (reminders, reports):  Works on localhost ✅
Test account linking (incoming /start):        Requires HTTPS + webhook ❌ on localhost

Admin Telegram Panel:   /admin/telegram
Test bot connection:    Click "Send to Admin (me)"
Test report format:     Select user → 1 day → "Send Report → My Telegram"
Test reminders:         Click "Remind All" or "Remind Selected User"
Register webhook:       After Vercel deploy → /admin/telegram → Register button
```

---

## SECTION 11 — Complete Test Checklist Before Going Live

```
[ ] 1. TELEGRAM_BOT_TOKEN set in .env.local — bot status shows green
[ ] 2. TELEGRAM_ADMIN_CHAT_ID set — admin chat ID shows configured
[ ] 3. Test message → admin: message received on Telegram ✅
[ ] 4. Raju fills Sadhana form for today
[ ] 5. Report preview (1 day, to admin): report received with Raju's data ✅
[ ] 6. Reminder test (single user Raju): reminder received ✅
[ ] 7. Remind All: correct sent/skipped counts ✅
[ ] 8. Mahendra's telegram_chat_id set (via SQL or linking)
[ ] 9. Report → counsellors: Mahendra receives Raju's report ✅
[ ] 10. Deployed to Vercel — NEXT_PUBLIC_APP_URL = Vercel URL in env vars
[ ] 11. Webhook registered from /admin/telegram → status shows green ✅
[ ] 12. User links Telegram from dashboard → receives confirmation ✅
[ ] 13. Full weekly report run → all counsellors receive reports ✅
[ ] 14. vercel.json committed → cron jobs running automatically ✅
```
