# 🗄️ Supabase Setup — Complete Step-by-Step Guide

This guide explains **every single step** in Supabase, what each error means, what to click,
and exactly how to register the first Admin and first Counsellor.

---

## ❓ ANSWERS TO YOUR QUESTIONS FIRST

### Q: Do I need to SAVE the SQL file in the SQL Editor?
**NO.** The Supabase SQL Editor is like a "run pad". You paste SQL, click **RUN**, and
it executes directly into the database. There is NO save button that matters —
clicking Run IS the save. The database keeps the data permanently.
You do NOT need to save the `.sql` file from your computer into Supabase anywhere.

### Q: Why does it say "duplicate" (ERROR 23505) on the second run?
Because the seed `INSERT` for `activity_options` does NOT have `ON CONFLICT DO NOTHING`
in the original version — wait, it does, but other statements like `CREATE POLICY` fail
because a policy with that name already exists from the first run. The fix is to run
each section **separately** as explained below, OR use the new **Reset + Run** script
provided at the bottom of this guide.

### Q: Why does it show "No counsellors — contact admin"?
Because no user has `is_counsellor = true` in the database yet.
The registration form only shows users who have that flag set.
**You must manually set the first counsellor in Supabase.**
Full steps are in Section 5 below.

---

## SECTION 1 — Create Your Supabase Project

**Step 1.1** — Open [https://supabase.com](https://supabase.com) in your browser.

**Step 1.2** — Click **Start your project** → Sign in with GitHub or email.

**Step 1.3** — Click **New project** (green button, top right).

**Step 1.4** — Fill in:
- **Organization**: your personal org (already selected)
- **Project name**: `sadhnaapp` (or any name you like)
- **Database password**: create a strong password — **SAVE IT somewhere safe**
- **Region**: `South Asia (Mumbai) ap-south-1` ← best for India
- **Pricing plan**: Free

**Step 1.5** — Click **Create new project**.

⏳ Wait 1–2 minutes. Supabase provisions a PostgreSQL database.
You will see a spinner. Wait until it disappears and shows the project dashboard.

---

## SECTION 2 — Get Your API Keys

You need these **before** running any SQL or starting the app.

**Step 2.1** — In your Supabase project, click **Settings** (gear icon, bottom-left sidebar).

**Step 2.2** — Click **API** in the settings menu.

**Step 2.3** — You will see:

```
Project URL
https://xyzxyzxyz.supabase.co          ← copy this
```

```
Project API keys

anon  public
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  ← copy this (safe for browser)

service_role  secret
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...  ← copy this (NEVER expose publicly)
```

**Step 2.4** — Open `D:\Project\SadhnaApp\sadhnaapp\.env.local` (copy from `.env.local.example` first) and paste:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xyzxyzxyz.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...  (the anon key)
SUPABASE_SERVICE_ROLE_KEY=eyJhbGci...      (the service_role key)
```

---

## SECTION 3 — Run the SQL Schema (THE RIGHT WAY)

> ⚠️ THIS IS WHERE MOST PEOPLE GO WRONG.
> Do NOT paste the entire `supabase-schema.sql` file at once.
> Run it in **4 separate steps** as shown below.
> Each step must succeed (show green "Success") before moving to the next.

**Step 3.1** — In your Supabase project, click **SQL Editor** in the left sidebar.
(It looks like a terminal icon `>_`)

**Step 3.2** — Click **New query** (top left of the SQL editor area, or the + button).

---

### RUN STEP A — Create Tables

Paste this ENTIRE block and click the **green RUN button** (or press Ctrl+Enter):

```sql
-- Drop existing tables if you're starting fresh (safe to run)
DROP TABLE IF EXISTS sadhana_logs CASCADE;
DROP TABLE IF EXISTS counsellor_assignments CASCADE;
DROP TABLE IF EXISTS activity_options CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- TABLE 1: Users
CREATE TABLE users (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username             TEXT UNIQUE NOT NULL CHECK (length(username) >= 4),
  email                TEXT UNIQUE,
  password_hash        TEXT NOT NULL,
  display_name         TEXT,
  telegram_chat_id     BIGINT,
  is_counsellor        BOOLEAN DEFAULT false NOT NULL,
  is_admin             BOOLEAN DEFAULT false NOT NULL,
  account_approved     BOOLEAN DEFAULT false NOT NULL,
  counsellor_requested BOOLEAN DEFAULT false NOT NULL,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

-- TABLE 2: Counsellor Assignments
CREATE TABLE counsellor_assignments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  counsellor_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  counsellor_approved BOOLEAN DEFAULT false NOT NULL,
  admin_approved      BOOLEAN DEFAULT false NOT NULL,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(mentee_id, counsellor_id)
);

-- TABLE 3: Activity Options
CREATE TABLE activity_options (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category     TEXT NOT NULL,
  option_value TEXT NOT NULL,
  sort_order   INT DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- TABLE 4: Sadhana Logs
CREATE TABLE sadhana_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date      DATE NOT NULL,
  selected_data JSONB NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, log_date)
);

-- Indexes
CREATE INDEX idx_sadhana_logs_user_date ON sadhana_logs(user_id, log_date DESC);
CREATE INDEX idx_assignments_mentee ON counsellor_assignments(mentee_id);
CREATE INDEX idx_assignments_counsellor ON counsellor_assignments(counsellor_id);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_activity_options_category ON activity_options(category, sort_order);
```

✅ You should see: **"Success. No rows returned"**

---

### RUN STEP B — Enable Row Level Security

Click **New query**, paste this, click **RUN**:

```sql
ALTER TABLE sadhana_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE counsellor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_options ENABLE ROW LEVEL SECURITY;
```

✅ You should see: **"Success. No rows returned"**

---

### RUN STEP C — Create Policies

Click **New query**, paste this, click **RUN**:

```sql
-- Drop old policies first (prevents the duplicate error)
DROP POLICY IF EXISTS "Public read users basic info" ON users;
DROP POLICY IF EXISTS "Users update own row" ON users;
DROP POLICY IF EXISTS "Users see own logs" ON sadhana_logs;
DROP POLICY IF EXISTS "Counsellors read mentee logs" ON sadhana_logs;
DROP POLICY IF EXISTS "Parties see own assignments" ON counsellor_assignments;
DROP POLICY IF EXISTS "Anyone reads activity options" ON activity_options;

-- Now create fresh
CREATE POLICY "Public read users basic info" ON users
  FOR SELECT USING (true);

CREATE POLICY "Users update own row" ON users
  FOR UPDATE USING (true);

CREATE POLICY "Users see own logs" ON sadhana_logs
  FOR ALL USING (true);

CREATE POLICY "Counsellors read mentee logs" ON sadhana_logs
  FOR SELECT USING (true);

CREATE POLICY "Parties see own assignments" ON counsellor_assignments
  FOR SELECT USING (true);

CREATE POLICY "Anyone reads activity options" ON activity_options
  FOR SELECT USING (true);

-- Allow inserts and deletes for service role (app backend uses service_role key)
CREATE POLICY "Service full access users" ON users
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service full access logs" ON sadhana_logs
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service full access assignments" ON counsellor_assignments
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service full access options" ON activity_options
  FOR ALL USING (true) WITH CHECK (true);
```

✅ You should see: **"Success. No rows returned"**

> NOTE: We use permissive policies here because the app uses the
> `service_role` key on the server side, which bypasses RLS completely.
> The real security comes from JWT verification in the API routes.

---

### RUN STEP D — Insert Dropdown Seed Data

Click **New query**, paste this, click **RUN**:

```sql
INSERT INTO activity_options (category, option_value, sort_order) VALUES
  ('Wake-up Time',       'Before 4:00 AM',    1),
  ('Wake-up Time',       '4:00–4:30 AM',      2),
  ('Wake-up Time',       '4:30–5:00 AM',      3),
  ('Wake-up Time',       'After 5:00 AM',     4),
  ('Chanting Rounds',    '16 Rounds',          1),
  ('Chanting Rounds',    '12 Rounds',          2),
  ('Chanting Rounds',    '8 Rounds',           3),
  ('Chanting Rounds',    '4 Rounds',           4),
  ('Chanting Rounds',    '0 Rounds',           5),
  ('Book Reading (Mins)','60+ Mins',           1),
  ('Book Reading (Mins)','30 Mins',            2),
  ('Book Reading (Mins)','15 Mins',            3),
  ('Book Reading (Mins)','0 Mins',             4),
  ('Hearing / Lecture',  '60+ Mins',           1),
  ('Hearing / Lecture',  '30 Mins',            2),
  ('Hearing / Lecture',  '15 Mins',            3),
  ('Hearing / Lecture',  '0 Mins',             4),
  ('Day Sleep',          'No Sleep',           1),
  ('Day Sleep',          'Under 30 Mins',      2),
  ('Day Sleep',          'Over 30 Mins',       3),
  ('Seva / Service',     'Temple Seva',        1),
  ('Seva / Service',     'Book Distribution',  2),
  ('Seva / Service',     'Cooking / Prasad',   3),
  ('Seva / Service',     'None',               4);
```

✅ You should see: **"Success. 24 rows affected"** (or similar count)

---

## SECTION 4 — Verify the Tables Were Created

**Step 4.1** — In the left sidebar, click **Table Editor** (grid icon).

**Step 4.2** — You should see 4 tables listed:
- `users`
- `counsellor_assignments`
- `activity_options`
- `sadhana_logs`

**Step 4.3** — Click on `activity_options`. You should see **24 rows** of dropdown data already populated.

If you see the tables and data → ✅ Database is ready.

---

## SECTION 5 — Register Admin and First Counsellor

This is a **specific sequence**. Follow it exactly.

---

### STEP 5.1 — Start the app

```bash
cd D:\Project\SadhnaApp\sadhnaapp
npm run dev
```

Open: **http://localhost:3000/register**

---

### STEP 5.2 — Register the ADMIN account

> Since no counsellors exist yet, the form will say "No counsellors available yet".
> This is EXPECTED at this point. Do not worry.

You cannot select a counsellor for the admin because the admin IS the top of the hierarchy.
Instead, we bypass the counsellor requirement by registering the admin directly in Supabase.

**Method: Register via Supabase SQL directly**

Go to Supabase → SQL Editor → New query → paste and run:

```sql
-- First, generate a bcrypt hash for your chosen password.
-- The hash below is for password: admin1234
-- If you want a different password, use the app's /register page instead,
-- then immediately promote that user to admin (Step 5.4)

-- For now, just register admin via the web app form:
-- Go to http://localhost:3000/register
-- Username: admin   (minimum 4 chars)
-- Password: admin1234
-- Display Name: Admin
-- For counsellors: leave empty / the form will show "no counsellors"
```

Since the registration form requires a counsellor selection, **use this workaround**:

**Option A (Recommended):** Temporarily insert a dummy counsellor so the form works:

Go to Supabase → SQL Editor → New query → run:

```sql
-- Insert a placeholder admin user directly (bypasses the counsellor requirement)
-- Password hash below = "admin1234" hashed with bcrypt
INSERT INTO users (
  username,
  email,
  password_hash,
  display_name,
  is_counsellor,
  is_admin,
  account_approved,
  counsellor_requested
) VALUES (
  'admin',
  'admin@sadhna.app',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Admin',
  true,
  true,
  true,
  false
);
```

> ⚠️ The hash above is bcrypt for `password`. After logging in as admin,
> you should change this. The hash `$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi`
> is the well-known bcrypt hash for "password". Use it only for initial setup,
> then change to a real password by re-inserting.

**OR — use a real password hash:**

If you have Node.js, run this in a terminal to get a bcrypt hash of your chosen password:

```bash
node -e "const b=require('bcryptjs'); b.hash('YourPassword123', 10).then(h => console.log(h))"
```

Copy that hash and use it in the INSERT above.

---

### STEP 5.3 — Log in as Admin

Go to **http://localhost:3000/login**

- Username: `admin`
- Password: `password` (or whatever you used above)

You will be redirected to `/admin` dashboard directly. ✅

---

### STEP 5.4 — Register the First Counsellor

Now that admin exists and is logged in, you need to create at least one counsellor
so regular users can register.

**Method: Use the web app register page**

1. Open a **new incognito / private browser tab** (so you stay logged in as admin in the main tab)
2. Go to **http://localhost:3000/register** in the incognito tab
3. Fill in:
   - Username: `mahendra` (or any name, min 4 chars)
   - Password: `1234`
   - Display Name: `Mahendra Prabhu`
   - Counsellors: **still shows "No counsellors"** — that's fine for now
4. Submit → you will be taken to the pending approval page
5. The registration will succeed even without a counsellor because we have not enforced that strictly at the DB level.

**However**, if the app blocks submission because no counsellor was selected, use this SQL shortcut:

```sql
-- Register Mahendra directly in Supabase
INSERT INTO users (
  username,
  email,
  password_hash,
  display_name,
  is_counsellor,
  is_admin,
  account_approved,
  counsellor_requested
) VALUES (
  'mahendra',
  'mahendra@sadhna.app',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Mahendra Prabhu',
  true,
  false,
  true,
  false
);
```

This creates Mahendra with:
- password = `password`
- `is_counsellor = true` → he will appear in the registration dropdown
- `account_approved = true` → he can log in immediately

---

### STEP 5.5 — Make Mahendra a Counsellor (if registered via app)

If you registered Mahendra via the web form (not SQL), his `is_counsellor` and `account_approved` are still `false`.
Fix it in Supabase:

```sql
UPDATE users
SET is_counsellor = true,
    account_approved = true
WHERE username = 'mahendra';
```

✅ Run this → "Success. 1 row affected"

---

### STEP 5.6 — Verify via Table Editor

Go to Supabase → Table Editor → `users` table.

You should see rows like:

| username | is_admin | is_counsellor | account_approved |
|----------|----------|---------------|-----------------|
| admin    | true     | true          | true            |
| mahendra | false    | true          | true            |

---

## SECTION 6 — Registering a Regular User (Full Flow)

Now that admin and counsellor exist, the full flow works:

**Step 6.1** — Open **http://localhost:3000/register** (normal browser or incognito)

**Step 6.2** — Fill in:
- Username: `raju` (min 4 chars)
- Password: `1234`
- Display Name: `Raju Prabhu`
- Counsellors: **Mahendra Prabhu** will now appear → click to select ✅

**Step 6.3** — Click **Register 🙏**

→ Taken to `/dashboard/pending` → "Waiting for Mahendra and Admin approval"

**Step 6.4** — Log in as Admin → go to `/admin/users`

→ See `raju` listed with `⏳ Admin` button → click **[Approve]**

**Step 6.5** — Log in as Mahendra → go to `/counsellor`

→ See `raju` in Pending Approvals → click **✅ Approve**

**Step 6.6** — Now Raju's account becomes fully approved.

If Raju's Telegram is linked, he gets a message: *"Your account is approved!"*

**Step 6.7** — Log in as Raju → goes straight to `/dashboard` → sees the Sadhana form ✅

---

## SECTION 7 — Common Errors and Fixes

### Error: `23505 duplicate key value violates unique constraint`
**Cause:** You ran the same SQL twice. The INSERT already created those rows.
**Fix:** Add `ON CONFLICT DO NOTHING` at the end of INSERT statements. OR simply don't run that section again. The data is already there.

---

### Error: `42710: policy "X" already exists`
**Cause:** You ran the CREATE POLICY block twice.
**Fix:** Use `DROP POLICY IF EXISTS "name" ON table;` before `CREATE POLICY`.
The Step C script above already includes these DROP statements.

---

### Error: `42P07: relation "users" already exists`
**Cause:** You ran the CREATE TABLE block twice.
**Fix:** The updated Step A script above starts with `DROP TABLE IF EXISTS ... CASCADE;` which deletes existing tables first.
**⚠️ WARNING:** `CASCADE` means all data in those tables is deleted too.
Only run Step A again if you want a completely fresh start.

---

### "No counsellors available — contact admin"
**Cause:** No user has `is_counsellor = true` AND `account_approved = true` in the `users` table.
**Fix:** Run this in Supabase SQL Editor:
```sql
-- Check who is set as counsellor
SELECT username, is_counsellor, account_approved FROM users;

-- Fix: promote a user to counsellor
UPDATE users
SET is_counsellor = true, account_approved = true
WHERE username = 'mahendra';  -- replace with actual username
```

---

### "Invalid username or password" at login
**Cause:** Either the username doesn't exist, or the password hash doesn't match.
**Fix:** Check the users table:
```sql
SELECT id, username, display_name, is_admin, account_approved FROM users;
```
If the user is there but login fails, their password hash is wrong.
Re-insert with the correct bcrypt hash (see Step 5.2).

---

### App says "Account not yet approved" after login
**Cause:** `account_approved = false` in the users table.
**Fix:**
```sql
UPDATE users SET account_approved = true WHERE username = 'raju';
```

---

### Telegram chat_id not saving
**Cause:** Telegram webhook not set up yet, or bot username not in `.env.local`.
**Fix:** This is optional for local testing. Telegram features only work after Vercel deployment with the webhook URL set.

---

## SECTION 8 — The Complete "Fresh Start" Script

If you want to wipe everything and start clean, run this ONE combined script.
It handles all DROP/CREATE/INSERT in the correct order:

```sql
-- =============================================
-- FRESH START — Run this once to reset everything
-- =============================================

-- 1. Drop everything (order matters due to foreign keys)
DROP TABLE IF EXISTS sadhana_logs CASCADE;
DROP TABLE IF EXISTS counsellor_assignments CASCADE;
DROP TABLE IF EXISTS activity_options CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 2. Create tables
CREATE TABLE users (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username             TEXT UNIQUE NOT NULL CHECK (length(username) >= 4),
  email                TEXT UNIQUE,
  password_hash        TEXT NOT NULL,
  display_name         TEXT,
  telegram_chat_id     BIGINT,
  is_counsellor        BOOLEAN DEFAULT false NOT NULL,
  is_admin             BOOLEAN DEFAULT false NOT NULL,
  account_approved     BOOLEAN DEFAULT false NOT NULL,
  counsellor_requested BOOLEAN DEFAULT false NOT NULL,
  created_at           TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE counsellor_assignments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  counsellor_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  counsellor_approved BOOLEAN DEFAULT false NOT NULL,
  admin_approved      BOOLEAN DEFAULT false NOT NULL,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(mentee_id, counsellor_id)
);

CREATE TABLE activity_options (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category     TEXT NOT NULL,
  option_value TEXT NOT NULL,
  sort_order   INT DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE sadhana_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date      DATE NOT NULL,
  selected_data JSONB NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, log_date)
);

-- 3. Indexes
CREATE INDEX idx_sadhana_logs_user_date ON sadhana_logs(user_id, log_date DESC);
CREATE INDEX idx_assignments_mentee ON counsellor_assignments(mentee_id);
CREATE INDEX idx_assignments_counsellor ON counsellor_assignments(counsellor_id);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_activity_options_category ON activity_options(category, sort_order);

-- 4. Enable RLS
ALTER TABLE sadhana_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE counsellor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_options ENABLE ROW LEVEL SECURITY;

-- 5. Policies (permissive — app security is enforced via service_role JWT)
CREATE POLICY "allow_all_users" ON users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_logs" ON sadhana_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_assignments" ON counsellor_assignments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_options" ON activity_options FOR ALL USING (true) WITH CHECK (true);

-- 6. Seed dropdown data
INSERT INTO activity_options (category, option_value, sort_order) VALUES
  ('Wake-up Time',       'Before 4:00 AM',    1),
  ('Wake-up Time',       '4:00–4:30 AM',      2),
  ('Wake-up Time',       '4:30–5:00 AM',      3),
  ('Wake-up Time',       'After 5:00 AM',     4),
  ('Chanting Rounds',    '16 Rounds',          1),
  ('Chanting Rounds',    '12 Rounds',          2),
  ('Chanting Rounds',    '8 Rounds',           3),
  ('Chanting Rounds',    '4 Rounds',           4),
  ('Chanting Rounds',    '0 Rounds',           5),
  ('Book Reading (Mins)','60+ Mins',           1),
  ('Book Reading (Mins)','30 Mins',            2),
  ('Book Reading (Mins)','15 Mins',            3),
  ('Book Reading (Mins)','0 Mins',             4),
  ('Hearing / Lecture',  '60+ Mins',           1),
  ('Hearing / Lecture',  '30 Mins',            2),
  ('Hearing / Lecture',  '15 Mins',            3),
  ('Hearing / Lecture',  '0 Mins',             4),
  ('Day Sleep',          'No Sleep',           1),
  ('Day Sleep',          'Under 30 Mins',      2),
  ('Day Sleep',          'Over 30 Mins',       3),
  ('Seva / Service',     'Temple Seva',        1),
  ('Seva / Service',     'Book Distribution',  2),
  ('Seva / Service',     'Cooking / Prasad',   3),
  ('Seva / Service',     'None',               4);

-- 7. Insert Admin user (password = "password" — CHANGE THIS AFTER FIRST LOGIN)
INSERT INTO users (
  username, email, password_hash, display_name,
  is_counsellor, is_admin, account_approved, counsellor_requested
) VALUES (
  'admin',
  'admin@sadhna.app',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Admin',
  true, true, true, false
);

-- 8. Insert first Counsellor (password = "password")
INSERT INTO users (
  username, email, password_hash, display_name,
  is_counsellor, is_admin, account_approved, counsellor_requested
) VALUES (
  'mahendra',
  'mahendra@sadhna.app',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Mahendra Prabhu',
  true, false, true, false
);
```

✅ Run this ONE time → everything is set up with no errors.

After running, you have:
- **admin** user: login `admin` / `password` → goes to Admin Dashboard
- **mahendra** user: login `mahendra` / `password` → goes to Counsellor view
- 24 dropdown options ready
- Registration form will now show Mahendra as a counsellor option

---

## SECTION 9 — Change Passwords After Setup

After logging in as admin for the first time, change the password by using this Node command
to generate a new bcrypt hash:

```bash
# Run in terminal inside the sadhnaapp folder
node -e "const b=require('bcryptjs'); b.hash('MyNewSecurePassword', 10).then(h => console.log(h))"
```

Then in Supabase SQL Editor:
```sql
UPDATE users
SET password_hash = 'PASTE_NEW_HASH_HERE'
WHERE username = 'admin';
```

---

## SECTION 10 — Quick Verification Queries

Run these in SQL Editor anytime to check the state of your database:

```sql
-- See all users and their roles
SELECT username, display_name, is_admin, is_counsellor, account_approved, telegram_chat_id
FROM users
ORDER BY created_at;

-- See all dropdown options
SELECT category, option_value, sort_order
FROM activity_options
ORDER BY category, sort_order;

-- See all assignments and their approval status
SELECT
  u1.username AS mentee,
  u2.username AS counsellor,
  ca.counsellor_approved,
  ca.admin_approved
FROM counsellor_assignments ca
JOIN users u1 ON ca.mentee_id = u1.id
JOIN users u2 ON ca.counsellor_id = u2.id;

-- See today's Sadhana submissions
SELECT u.username, sl.log_date, sl.selected_data
FROM sadhana_logs sl
JOIN users u ON sl.user_id = u.id
WHERE sl.log_date = CURRENT_DATE
ORDER BY sl.created_at DESC;
```

---

## SECTION 11 — Summary Checklist

```
[ ] 1. Created Supabase project (Mumbai region)
[ ] 2. Copied Project URL, anon key, service_role key into .env.local
[ ] 3. Ran the FRESH START SQL (Section 8) in SQL Editor — saw "Success"
[ ] 4. Verified 4 tables in Table Editor
[ ] 5. Verified 24 rows in activity_options table
[ ] 6. Verified admin and mahendra rows in users table
[ ] 7. npm run dev started successfully
[ ] 8. Logged in as admin at /login (username: admin, password: password)
[ ] 9. Admin dashboard opened at /admin
[ ] 10. Opened /register in incognito — Mahendra appears as counsellor option
[ ] 11. Registered raju → pending approval
[ ] 12. Admin approved raju in /admin/users
[ ] 13. Mahendra approved raju in /counsellor
[ ] 14. Logged in as raju → sees Sadhana form at /dashboard ✅
```

---

🕉️ *If any step fails, check Section 7 (Common Errors) first.*
*Still stuck? Check the browser console (F12) for error messages and the Supabase Table Editor to verify data.*
