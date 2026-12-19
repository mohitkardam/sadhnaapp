# 🛠️ SadhnaApp — Admin Operations Guide

Everything an Admin needs to manage users, reset passwords, handle forgotten credentials,
delete accounts, promote counsellors, and handle real-world scenarios.

All operations use **Supabase SQL Editor** (no code changes needed) or the
**Admin Dashboard** at `/admin`.

---

## TABLE OF CONTENTS

1. [How to Reset a User's Password](#1-how-to-reset-a-users-password)
2. [User Forgot Username or Password — Admin Recovery](#2-user-forgot-username-or-password--admin-recovery)
3. [How to Delete a User](#3-how-to-delete-a-user)
4. [How to Make Someone a Counsellor](#4-how-to-make-someone-a-counsellor)
5. [How to Remove Counsellor Role from Someone](#5-how-to-remove-counsellor-role-from-someone)
6. [How to Manually Approve a User](#6-how-to-manually-approve-a-user)
7. [How to Reject / Unapprove a User](#7-how-to-reject--unapprove-a-user)
8. [How to Change a User's Display Name](#8-how-to-change-a-users-display-name)
9. [How to Change a User's Username](#9-how-to-change-a-users-username)
10. [How to Reassign a User to a Different Counsellor](#10-how-to-reassign-a-user-to-a-different-counsellor)
11. [How to View All Users and Their Status](#11-how-to-view-all-users-and-their-status)
12. [How to View a Specific User's Sadhana History](#12-how-to-view-a-specific-users-sadhana-history)
13. [How to Delete a User's Wrong Log Entry](#13-how-to-delete-a-users-wrong-log-entry)
14. [How to Add a New Dropdown Option Without the App](#14-how-to-add-a-new-dropdown-option-without-the-app)
15. [How to Make Someone an Admin](#15-how-to-make-someone-an-admin)
16. [How to Remove Admin Access](#16-how-to-remove-admin-access)
17. [How to Check Why a User Is Still on Pending Screen](#17-how-to-check-why-a-user-is-still-on-pending-screen)
18. [How to Completely Reset the App (Fresh Start)](#18-how-to-completely-reset-the-app-fresh-start)
19. [Quick Reference — All Common SQL Commands](#19-quick-reference--all-common-sql-commands)

---

## WHERE TO RUN THESE COMMANDS

Every SQL command in this guide runs in:
**Supabase Dashboard → SQL Editor → New query → paste → RUN (Ctrl+Enter)**

You do NOT need to touch any code files. Everything is a database operation.

---

## 1. How to Reset a User's Password

A user tells you they forgot their password, or you want to give them a new one.

### Step 1 — Generate a bcrypt hash of the new password

Open a terminal in the `sadhnaapp` folder and run:

```bash
node -e "const b=require('bcryptjs'); b.hash('NewPassword123', 10).then(h => console.log(h))"
```

This prints something like:
```
$2b$10$abcdefghijklmnopqrstuvwxyz1234567890ABCDEFGHIJKLMNO
```

Copy that entire hash.

### Step 2 — Update in Supabase

```sql
UPDATE users
SET password_hash = '$2b$10$abcdefghijklmnopqrstuvwxyz1234567890ABCDEFGHIJKLMNO'
WHERE username = 'raju';
```

Replace `raju` with the actual username.
Replace the hash with the one you generated in Step 1.

✅ Expected: **"Success. 1 row affected"**

### Step 3 — Tell the user

Call or message the user their new password. They log in normally at `/login`.
They should change it to something private after logging in.

---

### Quick passwords for testing (hashes pre-generated)

| Password | bcrypt hash |
|----------|------------|
| `password` | `$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi` |
| `1234` | `$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy` |
| `hare1234` | Generate fresh with the node command above |

> Always generate a fresh hash for real users. The pre-generated ones are only for testing.

---

## 2. User Forgot Username or Password — Admin Recovery

### Scenario A: User forgot their password but remembers username

Follow Section 1 above. Reset the password, tell the user the new one.

---

### Scenario B: User forgot their username

```sql
-- Search by display name
SELECT id, username, display_name, created_at
FROM users
WHERE LOWER(display_name) LIKE '%raju%';

-- Or search by approximate username
SELECT id, username, display_name, created_at
FROM users
WHERE username LIKE '%raj%';
```

This finds the account. Tell the user their `username`.

---

### Scenario C: User forgot both username AND password

1. Find them by display name (Scenario B above).
2. Reset their password (Section 1 above).
3. Tell them both their `username` and the new password.

---

### Scenario D: User is locked out and cannot access the pending page

This happens if someone registered but forgot they even registered.

```sql
-- Find the account
SELECT id, username, display_name, account_approved, created_at
FROM users
WHERE LOWER(display_name) LIKE '%name%';

-- Reset password
UPDATE users
SET password_hash = '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE username = 'their_username';
```

Tell them: username + new password = `password`, and they can log in at `/login`.

---

## 3. How to Delete a User

### Delete via Admin Dashboard (easiest — no SQL needed)

Currently the app does not have a delete button in the UI.
Use Supabase SQL Editor for now.

### Delete via SQL

```sql
-- This deletes the user AND all their sadhana logs and assignments
-- (the CASCADE on foreign keys handles cleanup automatically)
DELETE FROM users
WHERE username = 'raju';
```

✅ Expected: **"Success. 1 row affected"**

The CASCADE automatically deletes:
- All `sadhana_logs` entries for this user
- All `counsellor_assignments` rows where this user is mentee or counsellor

> ⚠️ **This is permanent. There is no undo.** If you want to disable a user instead of deleting them, see Section 7 (Unapprove a user) — that locks them out without losing their data.

---

### Delete multiple users at once

```sql
-- Delete several users by username
DELETE FROM users
WHERE username IN ('raju', 'amit', 'testuser');
```

---

### Delete all test users (keep only admin and real counsellors)

```sql
-- Preview first (SELECT before DELETE — always a good habit)
SELECT username, display_name, created_at
FROM users
WHERE is_admin = false
  AND created_at > '2026-01-01'  -- adjust date to filter test accounts
  AND username LIKE 'test%';

-- If the preview looks right, delete them
DELETE FROM users
WHERE is_admin = false
  AND username LIKE 'test%';
```

---

## 4. How to Make Someone a Counsellor

### Method 1 — From the Admin Dashboard (no SQL needed)

1. Log in as Admin → go to `/admin/users`
2. Find the user in the table
3. Click the **"+ Make Counsellor"** button next to their name
4. It turns green and says **"🤝 Counsellor ON"**

Done. That user immediately appears in the registration form's counsellor dropdown.

---

### Method 2 — Supabase SQL

```sql
UPDATE users
SET is_counsellor = true
WHERE username = 'mahendra';
```

✅ Expected: **"Success. 1 row affected"**

The user will now:
- Appear in the counsellor dropdown on the registration form
- See a **"Mentees"** tab when they log in
- Receive weekly Sadhana reports of their mentees on Telegram

---

### Does the database structure need to change?

**No.** The `is_counsellor` column already exists on every user. It is just a `true/false` flag.
Flipping it to `true` is enough — no schema changes, no new tables, no code changes needed.

---

### Can someone be BOTH a user AND a counsellor at the same time?

**Yes, fully supported.** This is exactly how the hierarchy works.
Mahendra has `is_counsellor = true` and also has his own counsellor assigned.
He sees both tabs: **"My Sadhana"** and **"My Mentees"**.

---

## 5. How to Remove Counsellor Role from Someone

### Method 1 — Admin Dashboard

1. Go to `/admin/users`
2. Find the user — the button shows **"🤝 Counsellor ON"** (green)
3. Click it — it turns grey and says **"+ Make Counsellor"**

Done. They lose the Mentees tab immediately on next page load.

> Note: Their existing mentees are NOT reassigned automatically.
> You should manually reassign those mentees to another counsellor (Section 10).

---

### Method 2 — SQL

```sql
UPDATE users
SET is_counsellor = false
WHERE username = 'mahendra';
```

---

## 6. How to Manually Approve a User

### Method 1 — Admin Dashboard

1. Go to `/admin/users`
2. Find the user — they will have a **[Approve]** button next to their assignment row
3. Click **[Approve]** — this sets `admin_approved = true`
4. If the counsellor has also approved, the user's account unlocks automatically

---

### Method 2 — Force approve via SQL (skips counsellor approval too)

Use this when you want to bypass the normal flow entirely:

```sql
-- Step 1: Mark all assignments as fully approved
UPDATE counsellor_assignments
SET counsellor_approved = true, admin_approved = true
WHERE mentee_id = (SELECT id FROM users WHERE username = 'raju');

-- Step 2: Unlock the user account
UPDATE users
SET account_approved = true
WHERE username = 'raju';
```

The user will see the approval on their next "Check now" click on the pending page,
and be redirected to the dashboard automatically.

---

## 7. How to Reject / Unapprove a User

### Temporarily lock out an approved user (keeps their data)

```sql
UPDATE users
SET account_approved = false
WHERE username = 'raju';
```

The user will be redirected to the pending screen next time they try to access the app.
Their Sadhana logs are preserved. You can re-approve them anytime.

---

### Reject a pending assignment

From **Admin Dashboard → `/admin/users`**, find the assignment row and click **[Reject]**.

Or via SQL:
```sql
-- Remove the specific assignment
DELETE FROM counsellor_assignments
WHERE mentee_id = (SELECT id FROM users WHERE username = 'raju')
  AND counsellor_id = (SELECT id FROM users WHERE username = 'mahendra');
```

---

## 8. How to Change a User's Display Name

Display name is what appears on the dashboard (e.g., "Hare Krishna, Raju Prabhu!").

```sql
UPDATE users
SET display_name = 'Raju Das Prabhu'
WHERE username = 'raju';
```

The change shows immediately on next login (the JWT is refreshed on page reload).

---

## 9. How to Change a User's Username

> ⚠️ Usernames are used for login. After changing, the user MUST use the new username.

```sql
UPDATE users
SET username = 'raju_das'
WHERE username = 'raju';
```

Tell the user their new username. Their password stays the same.

---

## 10. How to Reassign a User to a Different Counsellor

### Scenario: Raju was assigned to Mahendra but needs to move to Surya

**Step 1 — Remove the old assignment**
```sql
DELETE FROM counsellor_assignments
WHERE mentee_id = (SELECT id FROM users WHERE username = 'raju')
  AND counsellor_id = (SELECT id FROM users WHERE username = 'mahendra');
```

**Step 2 — Add a new assignment**
```sql
INSERT INTO counsellor_assignments (mentee_id, counsellor_id, counsellor_approved, admin_approved)
VALUES (
  (SELECT id FROM users WHERE username = 'raju'),
  (SELECT id FROM users WHERE username = 'surya'),
  true,   -- pre-approve counsellor side
  true    -- pre-approve admin side
);
```

Raju's account stays approved and active. Surya will now appear as his counsellor.
Surya will receive Raju's weekly Telegram reports going forward.

---

### Add a second counsellor without removing the first

```sql
INSERT INTO counsellor_assignments (mentee_id, counsellor_id, counsellor_approved, admin_approved)
VALUES (
  (SELECT id FROM users WHERE username = 'raju'),
  (SELECT id FROM users WHERE username = 'surya'),
  true,
  true
);
```

Raju now has two counsellors. Both receive his weekly reports.

---

## 11. How to View All Users and Their Status

```sql
SELECT
  username,
  display_name,
  is_admin,
  is_counsellor,
  account_approved,
  CASE WHEN telegram_chat_id IS NOT NULL THEN '✅ Linked' ELSE '❌ Not linked' END AS telegram,
  created_at::DATE AS registered_on
FROM users
ORDER BY created_at DESC;
```

This gives you a clean table of every user with their status.

---

### View only pending (unapproved) users

```sql
SELECT u.username, u.display_name, u.created_at,
       ca.counsellor_approved, ca.admin_approved,
       c.username AS counsellor
FROM users u
LEFT JOIN counsellor_assignments ca ON ca.mentee_id = u.id
LEFT JOIN users c ON ca.counsellor_id = c.id
WHERE u.account_approved = false
  AND u.is_admin = false
ORDER BY u.created_at DESC;
```

---

### View counsellor hierarchy (who reports to whom)

```sql
SELECT
  m.username AS mentee,
  m.display_name AS mentee_name,
  c.username AS counsellor,
  c.display_name AS counsellor_name,
  ca.counsellor_approved,
  ca.admin_approved
FROM counsellor_assignments ca
JOIN users m ON ca.mentee_id = m.id
JOIN users c ON ca.counsellor_id = c.id
ORDER BY c.username, m.username;
```

---

## 12. How to View a Specific User's Sadhana History

```sql
-- Last 7 days for raju
SELECT
  log_date,
  selected_data->>'Wake-up Time' AS wake_up,
  selected_data->>'Chanting Rounds' AS chanting,
  selected_data->>'Book Reading (Mins)' AS reading,
  selected_data->>'Hearing / Lecture' AS hearing,
  selected_data->>'Day Sleep' AS sleep,
  selected_data->>'Seva / Service' AS seva
FROM sadhana_logs
WHERE user_id = (SELECT id FROM users WHERE username = 'raju')
ORDER BY log_date DESC
LIMIT 7;
```

---

### How many days has raju filled in the last 30 days?

```sql
SELECT COUNT(*) AS days_filled
FROM sadhana_logs
WHERE user_id = (SELECT id FROM users WHERE username = 'raju')
  AND log_date >= CURRENT_DATE - INTERVAL '30 days';
```

---

### Which users have NOT filled today?

```sql
SELECT u.username, u.display_name
FROM users u
WHERE u.account_approved = true
  AND u.is_admin = false
  AND u.id NOT IN (
    SELECT user_id FROM sadhana_logs WHERE log_date = CURRENT_DATE
  )
ORDER BY u.username;
```

---

## 13. How to Delete a User's Wrong Log Entry

### Delete today's entry for raju (so they can re-submit)

```sql
DELETE FROM sadhana_logs
WHERE user_id = (SELECT id FROM users WHERE username = 'raju')
  AND log_date = CURRENT_DATE;
```

The user can now re-submit today's Sadhana from their dashboard.

---

### Delete a specific date's entry

```sql
DELETE FROM sadhana_logs
WHERE user_id = (SELECT id FROM users WHERE username = 'raju')
  AND log_date = '2026-12-15';
```

---

### Correct a specific field in an existing log

```sql
UPDATE sadhana_logs
SET selected_data = selected_data || '{"Chanting Rounds": "16 Rounds"}'::jsonb
WHERE user_id = (SELECT id FROM users WHERE username = 'raju')
  AND log_date = '2026-12-15';
```

This updates only the `Chanting Rounds` field. All other fields stay as they were.

---

## 14. How to Add a New Dropdown Option Without the App

### Add a new option to an existing category

```sql
INSERT INTO activity_options (category, option_value, sort_order)
VALUES ('Chanting Rounds', '20 Rounds', 0);
```

It will immediately appear in the form for all users on next page load.

---

### Add a completely new activity category

```sql
INSERT INTO activity_options (category, option_value, sort_order) VALUES
  ('Deity Worship', 'Full Worship',       1),
  ('Deity Worship', 'Partial Worship',    2),
  ('Deity Worship', 'None',               3);
```

A new dropdown row appears on every user's Sadhana form immediately.

---

### Remove an option

```sql
DELETE FROM activity_options
WHERE category = 'Chanting Rounds'
  AND option_value = '20 Rounds';
```

> Note: Existing logs that already have this value are NOT affected — they still show the
> old value in history. Only new submissions will not have this option.

---

### Rename an option

```sql
UPDATE activity_options
SET option_value = '4:00 AM – 4:30 AM'
WHERE category = 'Wake-up Time'
  AND option_value = '4:00–4:30 AM';
```

---

## 15. How to Make Someone an Admin

Admins can see everything — all users, all logs, all assignments — and can approve/reject
any action. Only grant this to trusted people.

```sql
UPDATE users
SET is_admin = true,
    is_counsellor = true,    -- admins are also counsellors by default
    account_approved = true  -- admins are always approved
WHERE username = 'surya';
```

The user will see the **Admin** tab in the navbar on their next login.

> There is no limit on the number of admins. You can have multiple.

---

## 16. How to Remove Admin Access

```sql
UPDATE users
SET is_admin = false
WHERE username = 'surya';
```

The person loses the Admin tab and can no longer access `/admin`.
They can still use the app as a regular user/counsellor.

---

## 17. How to Check Why a User Is Still on Pending Screen

Run this diagnostic query for any stuck user:

```sql
SELECT
  u.username,
  u.display_name,
  u.account_approved,
  ca.id AS assignment_id,
  ca.counsellor_approved,
  ca.admin_approved,
  c.username AS counsellor_username
FROM users u
LEFT JOIN counsellor_assignments ca ON ca.mentee_id = u.id
LEFT JOIN users c ON ca.counsellor_id = c.id
WHERE u.username = 'raju';
```

Read the result:

| Situation | What you see | Fix |
|-----------|-------------|-----|
| No assignments at all | No rows returned | User registered without selecting a counsellor. Run Section 10 to assign one, then Section 6 to approve. |
| `counsellor_approved = false` | ⏳ | Counsellor hasn't approved. Ask them to log in to `/counsellor`, OR force-approve via SQL (Section 6, Method 2). |
| `admin_approved = false` | ⏳ | Go to `/admin/users` and click Approve, OR run SQL (Section 6, Method 2). |
| Both approved but `account_approved = false` | Bug state | Run: `UPDATE users SET account_approved = true WHERE username = 'raju';` |
| All true but user still sees pending | Stale JWT cookie | User needs to click **"Check now"** on the pending page. The page auto-calls `/api/auth/refresh` and redirects. |

---

## 18. How to Completely Reset the App (Fresh Start)

Use this ONLY if you want to wipe all users and start over.
Admin and counsellor accounts will also be deleted.

```sql
-- Wipe all data (keeps table structure intact)
TRUNCATE TABLE sadhana_logs CASCADE;
TRUNCATE TABLE counsellor_assignments CASCADE;
TRUNCATE TABLE users CASCADE;
TRUNCATE TABLE activity_options CASCADE;

-- Re-seed dropdown data
INSERT INTO activity_options (category, option_value, sort_order) VALUES
  ('Wake-up Time','Before 4:00 AM',1),('Wake-up Time','4:00–4:30 AM',2),
  ('Wake-up Time','4:30–5:00 AM',3),('Wake-up Time','After 5:00 AM',4),
  ('Chanting Rounds','16 Rounds',1),('Chanting Rounds','12 Rounds',2),
  ('Chanting Rounds','8 Rounds',3),('Chanting Rounds','4 Rounds',4),
  ('Chanting Rounds','0 Rounds',5),
  ('Book Reading (Mins)','60+ Mins',1),('Book Reading (Mins)','30 Mins',2),
  ('Book Reading (Mins)','15 Mins',3),('Book Reading (Mins)','0 Mins',4),
  ('Hearing / Lecture','60+ Mins',1),('Hearing / Lecture','30 Mins',2),
  ('Hearing / Lecture','15 Mins',3),('Hearing / Lecture','0 Mins',4),
  ('Day Sleep','No Sleep',1),('Day Sleep','Under 30 Mins',2),('Day Sleep','Over 30 Mins',3),
  ('Seva / Service','Temple Seva',1),('Seva / Service','Book Distribution',2),
  ('Seva / Service','Cooking / Prasad',3),('Seva / Service','None',4);

-- Re-create admin and first counsellor (password = "password" for both)
INSERT INTO users (username,email,password_hash,display_name,is_counsellor,is_admin,account_approved,counsellor_requested) VALUES
  ('admin','admin@sadhna.app','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Admin',true,true,true,false),
  ('mahendra','mahendra@sadhna.app','$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi','Mahendra Prabhu',true,false,true,false);
```

---

## 19. Quick Reference — All Common SQL Commands

Copy-paste any of these into Supabase SQL Editor as needed.

```sql
-- ── VIEW ──────────────────────────────────────────────────────────

-- All users
SELECT username, display_name, is_admin, is_counsellor, account_approved FROM users ORDER BY created_at;

-- All counsellor assignments
SELECT m.username AS mentee, c.username AS counsellor, ca.counsellor_approved, ca.admin_approved
FROM counsellor_assignments ca
JOIN users m ON ca.mentee_id = m.id
JOIN users c ON ca.counsellor_id = c.id;

-- Today's submissions
SELECT u.username, sl.log_date FROM sadhana_logs sl
JOIN users u ON sl.user_id = u.id WHERE sl.log_date = CURRENT_DATE;

-- Users who haven't filled today
SELECT username, display_name FROM users
WHERE account_approved = true AND is_admin = false
  AND id NOT IN (SELECT user_id FROM sadhana_logs WHERE log_date = CURRENT_DATE);


-- ── RESET PASSWORD ────────────────────────────────────────────────

-- Reset to "password"
UPDATE users SET password_hash = '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi'
WHERE username = 'raju';

-- Reset to "1234"
UPDATE users SET password_hash = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'
WHERE username = 'raju';


-- ── ROLES ─────────────────────────────────────────────────────────

-- Make counsellor
UPDATE users SET is_counsellor = true WHERE username = 'mahendra';

-- Remove counsellor
UPDATE users SET is_counsellor = false WHERE username = 'mahendra';

-- Make admin
UPDATE users SET is_admin = true, account_approved = true WHERE username = 'surya';

-- Remove admin
UPDATE users SET is_admin = false WHERE username = 'surya';


-- ── APPROVALS ─────────────────────────────────────────────────────

-- Force approve a user (bypass normal flow)
UPDATE counsellor_assignments SET counsellor_approved = true, admin_approved = true
WHERE mentee_id = (SELECT id FROM users WHERE username = 'raju');
UPDATE users SET account_approved = true WHERE username = 'raju';

-- Unapprove / lock a user
UPDATE users SET account_approved = false WHERE username = 'raju';


-- ── DELETE ────────────────────────────────────────────────────────

-- Delete one user (cascades all logs and assignments)
DELETE FROM users WHERE username = 'raju';

-- Delete a wrong log entry
DELETE FROM sadhana_logs
WHERE user_id = (SELECT id FROM users WHERE username = 'raju')
  AND log_date = CURRENT_DATE;


-- ── REASSIGN COUNSELLOR ───────────────────────────────────────────

-- Remove old counsellor
DELETE FROM counsellor_assignments
WHERE mentee_id = (SELECT id FROM users WHERE username = 'raju')
  AND counsellor_id = (SELECT id FROM users WHERE username = 'mahendra');

-- Assign new counsellor (pre-approved)
INSERT INTO counsellor_assignments (mentee_id, counsellor_id, counsellor_approved, admin_approved)
VALUES (
  (SELECT id FROM users WHERE username = 'raju'),
  (SELECT id FROM users WHERE username = 'surya'),
  true, true
);


-- ── DISPLAY / USERNAME ────────────────────────────────────────────

UPDATE users SET display_name = 'Raju Prabhu' WHERE username = 'raju';
UPDATE users SET username = 'raju_new' WHERE username = 'raju';
```

---

## TIPS

- **Always run `SELECT` before `DELETE`** — verify you have the right rows first.
- **TRUNCATE is faster than DELETE** when clearing entire tables, but both are permanent.
- **The `CASCADE` on foreign keys** means deleting a user automatically cleans up all their logs and assignments — you never get orphan data.
- **No code restart needed** for any of these operations — changes are live immediately.
- **Telegram chat_id** is linked when the user clicks "Link Telegram" in the app. You cannot set this manually unless you know the user's Telegram chat ID.
- **Multiple admins are fine** — each one has full access. Useful for having a backup admin.
- **Counsellor role is additive** — giving someone `is_counsellor = true` does not change anything else about their account. It simply adds the Mentees tab to their dashboard and adds them to the registration dropdown.

---

*🕉️ For any operation not covered here, run a SELECT query first to understand the data,
then craft the appropriate UPDATE/DELETE/INSERT.*
