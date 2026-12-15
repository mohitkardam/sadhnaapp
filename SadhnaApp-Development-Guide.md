# SadhnaApp — Complete Development Guide
> A spiritual practice (Sadhana) tracking web app with counsellor hierarchy, automated Telegram reports, and an admin dashboard. Deployed on **Vercel** (free tier) with **Supabase** as the backend.

---

## Table of Contents
1. [Project Overview](#1-project-overview)
2. [Core Requirements Summary](#2-core-requirements-summary)
3. [Tech Stack](#3-tech-stack)
4. [Architecture Overview](#4-architecture-overview)
5. [Database Design (Supabase)](#5-database-design-supabase)
6. [Project Folder Structure](#6-project-folder-structure)
7. [Step-by-Step Development Procedure](#7-step-by-step-development-procedure)
   - [Phase 0 — Accounts & Tooling Setup](#phase-0--accounts--tooling-setup)
   - [Phase 1 — Supabase Database Setup](#phase-1--supabase-database-setup)
   - [Phase 2 — Next.js Project Bootstrap](#phase-2--nextjs-project-bootstrap)
   - [Phase 3 — Authentication & Registration](#phase-3--authentication--registration)
   - [Phase 4 — Approval Flow](#phase-4--approval-flow)
   - [Phase 5 — Daily Sadhana Form](#phase-5--daily-sadhana-form)
   - [Phase 6 — User Dashboard](#phase-6--user-dashboard)
   - [Phase 7 — Counsellor Dashboard](#phase-7--counsellor-dashboard)
   - [Phase 8 — Admin Dashboard](#phase-8--admin-dashboard)
   - [Phase 9 — Telegram Bot Integration](#phase-9--telegram-bot-integration)
   - [Phase 10 — Vercel Cron Jobs (Reminders & Reports)](#phase-10--vercel-cron-jobs-reminders--reports)
   - [Phase 11 — Deploy to Vercel](#phase-11--deploy-to-vercel)
8. [Vercel Configuration](#8-vercel-configuration)
9. [Environment Variables](#9-environment-variables)
10. [Key Screens & UI Flow](#10-key-screens--ui-flow)
11. [Security Checklist](#11-security-checklist)
12. [Additional Enhancements (Recommended)](#12-additional-enhancements-recommended)
13. [Free Tier Limits Reference](#13-free-tier-limits-reference)

---

## 1. Project Overview

**SadhnaApp** is a web application for devotees to log their daily spiritual practices (Sadhana). Key highlights:

- **Minimal-typing experience** — all form fields use dropdowns, no free-text required.
- **Counsellor hierarchy** — a user can be both a mentee *and* a counsellor simultaneously (e.g., Mahendra reports to Surya, but also guides Raju).
- **Two-step approval gate** — a user's daily form is locked until their assigned counsellor **and** the admin approve their account.
- **Automated Telegram reports** — every 7th day, the system sends a formatted summary to the counsellor automatically.
- **Daily reminders** — users who haven't filled the form by 9 PM get a Telegram nudge.
- **Admin full oversight** — the admin can see, filter, and act on everything in real time.

---

## 2. Core Requirements Summary

| # | Requirement |
|---|-------------|
| 1 | User registers with a short username and password (minimum characters for quick login). |
| 2 | During registration, user selects up to **2 counsellors**. |
| 3 | Daily Sadhana form uses **dropdowns only** — no free typing. |
| 4 | Every **7th day**, a detailed Sadhana report is sent to the counsellor. |
| 5 | Reports are delivered via **Telegram** (free, reliable). |
| 6 | **Admin** can see all data at any time — not just at the 7-day mark. |
| 7 | If a user hasn't filled the form, an **auto-reminder** is sent via Telegram. |
| 8 | After registration and counsellor selection, **both counsellor and admin must approve** before the user can log entries. |
| 9 | Admin has a **dashboard** to monitor all activities. |
| 10 | Dual-role support — a person can be both a **User** and a **Counsellor** simultaneously. |

---

## 3. Tech Stack

| Layer | Tool | Reason |
|-------|------|--------|
| **Frontend + API** | [Next.js 14](https://nextjs.org/) (App Router) | Single codebase for UI + serverless API routes; perfect for Vercel. |
| **Hosting** | [Vercel](https://vercel.com/) (Free tier) | Auto-deploy from GitHub, built-in Cron Jobs, Edge Functions, global CDN. |
| **Database + Auth** | [Supabase](https://supabase.com/) (Free tier) | PostgreSQL, Row-Level Security, built-in auth, real-time queries. |
| **Messaging** | [Telegram Bot API](https://core.telegram.org/bots/api) | 100% free, reliable push notifications and reports. |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) | Utility-first, fast to build mobile-first layouts. |
| **PDF Reports** (optional) | [pdf-lib](https://pdf-lib.js.org/) | Generate 7-day PDF summaries in a serverless function. |
| **Package Manager** | npm / pnpm | Standard Node.js tooling. |

> **Why not Cloudflare?** Supabase + Vercel is faster to set up for role-based Row-Level Security and counsellor hierarchy logic. Both are free.

---

## 4. Architecture Overview

```
Browser (Mobile / Desktop)
        │
        ▼
  Next.js App on Vercel
  ┌─────────────────────────────────────┐
  │  Pages / Components (App Router)    │
  │  /register  /login  /dashboard      │
  │  /admin     /counsellor             │
  │                                     │
  │  API Routes (/api/*)                │
  │  - /api/auth/register               │
  │  - /api/auth/login                  │
  │  - /api/sadhana/submit              │
  │  - /api/approve                     │
  │  - /api/cron/daily-reminder   ◄─────┼── Vercel Cron (9 PM daily)
  │  - /api/cron/weekly-report    ◄─────┼── Vercel Cron (Sunday 8 PM)
  └───────────┬─────────────────────────┘
              │
        Supabase (PostgreSQL)
        ┌─────────────────────┐
        │  users              │
        │  counsellor_assignments │
        │  activity_options   │
        │  sadhana_logs       │
        └─────────────────────┘
              │
        Telegram Bot API
        (Reminders + 7-day reports)
```

---

## 5. Database Design (Supabase)

### Table 1: `users`
```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username        TEXT UNIQUE NOT NULL,            -- short login ID (min 4 chars)
  email           TEXT UNIQUE,                     -- auto-generated: username@sadhna.app
  password_hash   TEXT NOT NULL,
  display_name    TEXT,
  telegram_chat_id BIGINT,                         -- captured during Telegram link step
  is_counsellor   BOOLEAN DEFAULT false,           -- true = can be assigned as counsellor
  is_admin        BOOLEAN DEFAULT false,
  account_approved BOOLEAN DEFAULT false,          -- unlocked only after both approvals
  counsellor_requested BOOLEAN DEFAULT false,      -- true = applied to also be counsellor
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### Table 2: `counsellor_assignments`
```sql
CREATE TABLE counsellor_assignments (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  counsellor_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  counsellor_approved BOOLEAN DEFAULT false,
  admin_approved    BOOLEAN DEFAULT false,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(mentee_id, counsellor_id)               -- prevents duplicate assignments
);
```
> **Logic:** `account_approved` on `users` is set to `true` only when **both** `counsellor_approved` AND `admin_approved` are `true` on at least one assignment row.

### Table 3: `activity_options`
```sql
CREATE TABLE activity_options (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category      TEXT NOT NULL,     -- e.g. 'Chanting Rounds', 'Wake-up Time'
  option_value  TEXT NOT NULL,     -- e.g. '16 Rounds', '4:00–4:30 AM'
  sort_order    INT DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
```
> **Why a table?** The Admin can add/edit dropdown options from the dashboard without touching any code.

### Table 4: `sadhana_logs`
```sql
CREATE TABLE sadhana_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id) ON DELETE CASCADE,
  log_date      DATE NOT NULL,
  selected_data JSONB NOT NULL,     -- { "Chanting Rounds": "16 Rounds", "Wake-up Time": "4:00–4:30 AM", ... }
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, log_date)         -- one entry per user per day
);
```

### Seed: Default Dropdown Options
```sql
INSERT INTO activity_options (category, option_value, sort_order) VALUES
  ('Wake-up Time',       'Before 4:00 AM',     1),
  ('Wake-up Time',       '4:00–4:30 AM',       2),
  ('Wake-up Time',       '4:30–5:00 AM',       3),
  ('Wake-up Time',       'After 5:00 AM',      4),
  ('Chanting Rounds',    '16 Rounds',           1),
  ('Chanting Rounds',    '12 Rounds',           2),
  ('Chanting Rounds',    '8 Rounds',            3),
  ('Chanting Rounds',    '4 Rounds',            4),
  ('Chanting Rounds',    '0 Rounds',            5),
  ('Book Reading (Mins)','60+ Mins',            1),
  ('Book Reading (Mins)','30 Mins',             2),
  ('Book Reading (Mins)','15 Mins',             3),
  ('Book Reading (Mins)','0 Mins',              4),
  ('Hearing / Lecture',  '60+ Mins',            1),
  ('Hearing / Lecture',  '30 Mins',             2),
  ('Hearing / Lecture',  '15 Mins',             3),
  ('Hearing / Lecture',  '0 Mins',              4),
  ('Day Sleep',          'No Sleep',            1),
  ('Day Sleep',          'Under 30 Mins',       2),
  ('Day Sleep',          'Over 30 Mins',        3),
  ('Seva / Service',     'Temple Seva',         1),
  ('Seva / Service',     'Book Distribution',   2),
  ('Seva / Service',     'Cooking / Prasad',    3),
  ('Seva / Service',     'None',                4);
```

### Row-Level Security (RLS) Policies
```sql
-- Users can only read/write their own logs
ALTER TABLE sadhana_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own logs" ON sadhana_logs
  FOR ALL USING (auth.uid() = user_id);

-- Counsellors can read logs of their mentees
CREATE POLICY "Counsellors see mentee logs" ON sadhana_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM counsellor_assignments
      WHERE counsellor_id = auth.uid()
        AND mentee_id = sadhana_logs.user_id
        AND counsellor_approved = true
        AND admin_approved = true
    )
  );

-- Admin can read everything
CREATE POLICY "Admin full access" ON sadhana_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND is_admin = true)
  );
```

---

## 6. Project Folder Structure

```
sadhnaapp/
├── app/                          # Next.js App Router
│   ├── layout.tsx                # Root layout (fonts, globals)
│   ├── page.tsx                  # Landing / redirect page
│   ├── (auth)/
│   │   ├── register/page.tsx     # Registration form
│   │   └── login/page.tsx        # Login form
│   ├── dashboard/
│   │   ├── page.tsx              # User: today's sadhana form + history
│   │   └── pending/page.tsx      # "Waiting for approval" screen
│   ├── counsellor/
│   │   └── page.tsx              # Counsellor: pending approvals + mentee grid
│   ├── admin/
│   │   ├── page.tsx              # Admin: overview cards
│   │   ├── users/page.tsx        # User management + approvals
│   │   ├── monitor/page.tsx      # Live sadhana monitor
│   │   └── options/page.tsx      # Dropdown manager
│   └── api/
│       ├── auth/
│       │   ├── register/route.ts
│       │   └── login/route.ts
│       ├── sadhana/
│       │   ├── submit/route.ts
│       │   └── history/route.ts
│       ├── approve/route.ts
│       ├── telegram/
│       │   └── connect/route.ts  # Webhook to capture chat_id
│       └── cron/
│           ├── daily-reminder/route.ts
│           └── weekly-report/route.ts
├── components/
│   ├── SadhanaForm.tsx           # The zero-typing dropdown form
│   ├── WeekGrid.tsx              # 7-day visual grid
│   ├── MenteeCard.tsx            # Counsellor view card per mentee
│   ├── ApprovalTable.tsx         # Admin approvals table
│   └── DropdownManager.tsx       # Admin: add/edit activity options
├── lib/
│   ├── supabase.ts               # Supabase client (server-side)
│   ├── supabase-browser.ts       # Supabase client (browser-side)
│   ├── telegram.ts               # Telegram Bot API helpers
│   └── auth.ts                   # Session helpers
├── middleware.ts                 # Route protection (redirect unapproved users)
├── vercel.json                   # Cron job schedule definitions
├── .env.local                    # Local environment variables (never commit)
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 7. Step-by-Step Development Procedure

---

### Phase 0 — Accounts & Tooling Setup

**Step 0.1 — Install prerequisites**
```bash
# Node.js 18+ required
node -v

# Install Next.js globally (optional) or use npx
npm install -g create-next-app
```

**Step 0.2 — Create accounts (all free)**
1. **GitHub** — [github.com](https://github.com) → Create a new repo `sadhnaapp` (private or public).
2. **Vercel** — [vercel.com](https://vercel.com) → Sign up with your GitHub account.
3. **Supabase** — [supabase.com](https://supabase.com) → Sign up → Create a new project (note the region, pick one close to your users, e.g., `ap-south-1` for India).
4. **Telegram Bot** — Open Telegram → Search `@BotFather` → Send `/newbot` → Follow prompts → **Save your Bot API Token** (looks like `7123456789:AAF-abc...`).

---

### Phase 1 — Supabase Database Setup

**Step 1.1 — Run the SQL schema**
1. Open your Supabase project → go to **SQL Editor**.
2. Paste and run the four `CREATE TABLE` statements from [Section 5](#5-database-design-supabase) one at a time.
3. Run the seed `INSERT` for activity_options.
4. Run all three RLS policy scripts.

**Step 1.2 — Create the first Admin user manually**
```sql
-- After running the schema, insert your admin account
INSERT INTO users (username, email, password_hash, is_admin, is_counsellor, account_approved)
VALUES (
  'admin',
  'admin@sadhna.app',
  -- Use bcrypt hash. For now use a placeholder; you will update via app later.
  '$2b$10$placeholder_hash',
  true,
  true,
  true
);
```
> You will update the password properly via the registration API in Phase 3.

**Step 1.3 — Collect Supabase credentials**

Go to **Project Settings → API** in Supabase. Copy:
- `Project URL` (e.g., `https://xyzxyz.supabase.co`)
- `anon public` key
- `service_role` key (keep this secret — server-side only)

---

### Phase 2 — Next.js Project Bootstrap

**Step 2.1 — Create the project**
```bash
npx create-next-app@latest sadhnaapp \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir=false \
  --import-alias "@/*"

cd sadhnaapp
```

**Step 2.2 — Install dependencies**
```bash
npm install @supabase/supabase-js @supabase/ssr
npm install bcryptjs jsonwebtoken
npm install pdf-lib        # for optional PDF report generation
npm install date-fns       # date formatting
npm install -D @types/bcryptjs @types/jsonwebtoken
```

**Step 2.3 — Create `.env.local`**
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Telegram
TELEGRAM_BOT_TOKEN=7123456789:AAF-your-bot-token
TELEGRAM_ADMIN_CHAT_ID=your-personal-telegram-chat-id

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=a-long-random-secret-string-for-securing-cron-endpoints
```
> **CRON_SECRET** protects your cron endpoints from being triggered by anyone other than Vercel.

**Step 2.4 — Supabase client helpers**

Create `lib/supabase.ts` (server-side):
```typescript
import { createClient } from '@supabase/supabase-js';

// Use service role for server-side operations (bypasses RLS when needed)
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Use anon key for user-scoped operations (respects RLS)
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);
```

Create `lib/supabase-browser.ts` (client-side):
```typescript
import { createBrowserClient } from '@supabase/ssr';

export const createSupabaseBrowserClient = () =>
  createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
```

**Step 2.5 — Push to GitHub**
```bash
git init
git add .
git commit -m "Initial Next.js setup"
git remote add origin https://github.com/YOUR_USERNAME/sadhnaapp.git
git push -u origin main
```

---

### Phase 3 — Authentication & Registration

**Step 3.1 — Registration API (`/api/auth/register/route.ts`)**

Logic:
1. Accept `username`, `password`, `displayName`, `counsellorIds[]` (up to 2).
2. Validate: username ≥ 4 chars, password ≥ 4 chars, at least 1 counsellor selected.
3. Check username is not already taken.
4. Hash the password with `bcryptjs`.
5. Insert into `users` table with `account_approved = false`.
6. Insert rows into `counsellor_assignments` for each selected counsellor.
7. Notify each selected counsellor via Telegram: *"Hare Krishna! [username] has requested you as their counsellor. Please log in to approve."*
8. Notify admin via Telegram: *"New registration: [username]. Please review and approve."*
9. Return `{ success: true }`.

**Step 3.2 — Login API (`/api/auth/login/route.ts`)**

Logic:
1. Accept `username`, `password`.
2. Fetch user by username from `users` table.
3. Compare password hash with `bcryptjs.compare()`.
4. If valid, create a signed JWT (`jsonwebtoken`) with `{ userId, isAdmin, isCounsellor, accountApproved }`.
5. Set the JWT as an **HttpOnly cookie** (not accessible by JavaScript, prevents XSS).
6. Return `{ success: true, accountApproved: boolean }`.

**Step 3.3 — Middleware for route protection (`middleware.ts`)**
```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

export async function middleware(request: NextRequest) {
  const token = request.cookies.get('sadhna_token')?.value;
  const { pathname } = request.nextUrl;

  // Public routes — no token needed
  if (['/login', '/register', '/'].includes(pathname)) {
    return NextResponse.next();
  }

  // All other routes require a valid token
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET!));

    // Admin-only routes
    if (pathname.startsWith('/admin') && !payload.isAdmin) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    // Unapproved users can only see the pending page
    if (!payload.accountApproved && pathname !== '/dashboard/pending') {
      return NextResponse.redirect(new URL('/dashboard/pending', request.url));
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

**Step 3.4 — Registration page UI (`app/(auth)/register/page.tsx`)**

Key UI elements:
- **Username** input: `minLength={4}` `maxLength={20}`, no spaces allowed.
- **Password** input: `minLength={4}`, `type="password"`.
- **Display Name** input (optional, for greeting).
- **Counsellor multi-select**: fetches all users with `is_counsellor = true`. Allow up to 2 selections — disable further selection once 2 are chosen.
- **"Apply to also be a Counsellor"** checkbox (request; admin approves).
- **"Link Telegram for Reminders"** button — opens `https://t.me/YOUR_BOT_USERNAME?start=USERID` in a new tab. This deep link triggers the Telegram bot webhook to capture the user's `chat_id`.

---

### Phase 4 — Approval Flow

**Step 4.1 — Pending approval screen (`app/dashboard/pending/page.tsx`)**

Show:
- *"Your registration is submitted! Waiting for approval."*
- List of assigned counsellors with their approval status (✅ / ⏳).
- Admin approval status (✅ / ⏳).
- A **Refresh** button (or auto-poll every 30 seconds using `setInterval`).
- Once `account_approved` becomes `true`, redirect to `/dashboard`.

**Step 4.2 — Approve API (`/api/approve/route.ts`)**

Logic:
1. Requires a valid JWT (counsellor or admin).
2. Accepts `{ assignmentId, type: 'counsellor' | 'admin' }`.
3. Updates `counsellor_approved` or `admin_approved` on the matching `counsellor_assignments` row.
4. After update, check if **both** are now `true`. If yes, set `users.account_approved = true` for the mentee.
5. If newly approved, send Telegram message to the mentee: *"Hare Krishna [name]! Your account is approved. Fill your Sadhana here: [APP_URL]"*.

**Step 4.3 — Circular dependency prevention**

When fetching the counsellor list for the registration dropdown, run this query to exclude invalid options:
```sql
-- Get eligible counsellors for user X (excludes X themselves and
-- anyone who already has X as their counsellor)
SELECT u.id, u.username, u.display_name
FROM users u
WHERE u.is_counsellor = true
  AND u.id != :current_user_id
  AND u.id NOT IN (
    SELECT ca.counsellor_id
    FROM counsellor_assignments ca
    WHERE ca.mentee_id = :current_user_id
  );
```

---

### Phase 5 — Daily Sadhana Form

**Step 5.1 — Form component (`components/SadhanaForm.tsx`)**

On load:
1. Fetch all `activity_options`, grouped by `category`.
2. Fetch today's existing log for this user (if already submitted, show read-only view with an edit button).
3. Auto-select today's date. Show a "Log for Yesterday" toggle for cases where user forgot.

Render one `<select>` per category, populated from the database.

Submit button calls `POST /api/sadhana/submit` with:
```json
{
  "log_date": "2026-12-12",
  "selected_data": {
    "Wake-up Time": "4:00–4:30 AM",
    "Chanting Rounds": "16 Rounds",
    "Book Reading (Mins)": "30 Mins",
    "Hearing / Lecture": "15 Mins",
    "Day Sleep": "No Sleep",
    "Seva / Service": "Temple Seva"
  }
}
```

**Step 5.2 — Submit API (`/api/sadhana/submit/route.ts`)**

1. Verify JWT and that `account_approved = true`.
2. Upsert into `sadhana_logs` using `ON CONFLICT (user_id, log_date) DO UPDATE`.
3. Return `{ success: true }`.

**Step 5.3 — History API (`/api/sadhana/history/route.ts`)**

Returns the last 7 (or N) log entries for the requesting user. Used to render the weekly overview grid on the dashboard.

---

### Phase 6 — User Dashboard

**Route:** `/dashboard`

**What the user sees:**
```
┌─────────────────────────────────────────────────┐
│  🙏 Hare Krishna, Raju!                         │
│  Counsellors: Mahendra ✅  Surya ✅              │
├─────────────────────────────────────────────────┤
│  TODAY'S SADHANA — Dec 12, 2026                 │
│                                                 │
│  Wake-up Time:        [4:00–4:30 AM       ▼]   │
│  Chanting Rounds:     [16 Rounds          ▼]   │
│  Book Reading:        [30 Mins            ▼]   │
│  Hearing / Lecture:   [15 Mins            ▼]   │
│  Day Sleep:           [No Sleep           ▼]   │
│  Seva / Service:      [Temple Seva        ▼]   │
│                                                 │
│           [ ✅ Submit Today's Sadhana ]         │
├─────────────────────────────────────────────────┤
│  LAST 7 DAYS                                    │
│  Dec 6 ✅ | Dec 7 ✅ | Dec 8 ❌ | Dec 9 ✅ ... │
└─────────────────────────────────────────────────┘
```

If `is_counsellor = true`, show a **tab switcher** at the top:
```
[ My Sadhana ]  |  [ My Mentees 🔴2 ]
```

---

### Phase 7 — Counsellor Dashboard

**Route:** `/counsellor` (or second tab on `/dashboard`)

**What Mahendra sees:**

```
┌─────────────────────────────────────────────────┐
│  PENDING APPROVALS                              │
│  Raju wants to add you as counsellor  [✅ Approve] [❌ Reject] │
│  Amit wants to add you as counsellor  [✅ Approve] [❌ Reject] │
├─────────────────────────────────────────────────┤
│  MY MENTEES (Approved)                          │
│                                                 │
│  Raju       Dec 12: ✅ 16 Rnds  [View 7-Day]   │
│  Priya      Dec 12: ❌ Missed    [Send Reminder]│
└─────────────────────────────────────────────────┘
```

- **[View 7-Day]** opens a modal/page showing the mentee's last 7 entries in detail.
- **[Send Reminder]** calls a manual Telegram reminder API for that specific mentee.

---

### Phase 8 — Admin Dashboard

**Route:** `/admin`

**Tab 1 — Overview Cards**
```
┌──────────┐ ┌──────────┐ ┌──────────────────┐ ┌──────────────┐
│  Users   │ │Counsellrs│ │ Today's Submissns │ │   Pending    │
│    48    │ │    8     │ │   39 / 48 (81%)  │ │  2 New       │
└──────────┘ └──────────┘ └──────────────────┘ └──────────────┘
```

**Tab 2 — User Management**

| Username | Role | Assigned Counsellors | C. Approved | Admin Action |
|----------|------|----------------------|-------------|--------------|
| raju | User | Mahendra | ✅ Yes | [Approve] [Reject] |
| mahendra | User + Counsellor | Surya | ✅ Yes | ✅ Active · Toggle Counsellor: [ON] |
| amit | Pending | Mahendra, Surya | ⏳ Wait | [Force Approve] [Edit] |

**Tab 3 — Live Sadhana Monitor**
- Filter by **Counsellor Group**, **Date Range**, or **Individual User**.
- Grid view: each row is a user, each column is a date, each cell shows ✅/❌ with the round count.
- Click any cell to see full day breakdown.
- **[Send Manual Reminder]** button per user.

**Tab 4 — Dropdown Manager**
- Lists all categories and their options.
- **[+ Add Option]** button per category to add new dropdown values without code changes.
- **[Delete]** button per option.
- **[+ Add New Category]** to add entirely new Sadhana activity types.

---

### Phase 9 — Telegram Bot Integration

**Step 9.1 — Create the bot**
1. In Telegram, message `@BotFather`.
2. Send `/newbot` → Enter bot name (e.g., `SadhnaApp`) → Enter username (e.g., `SadhnaAppBot`).
3. Copy the **Bot Token** to `.env.local` as `TELEGRAM_BOT_TOKEN`.

**Step 9.2 — Set the webhook**

After deploying to Vercel (Phase 11), call this URL once to register your webhook:
```
https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook?url=https://YOUR_APP.vercel.app/api/telegram/connect
```

**Step 9.3 — Telegram webhook handler (`/api/telegram/connect/route.ts`)**

When a user opens the bot (via the registration deep link), Telegram sends a POST to this endpoint:
```typescript
export async function POST(req: Request) {
  const body = await req.json();
  const message = body.message;

  if (message?.text?.startsWith('/start')) {
    const userId = message.text.split(' ')[1]; // the user ID passed in the deep link
    const chatId = message.chat.id;

    // Save chatId to users table
    await supabaseAdmin
      .from('users')
      .update({ telegram_chat_id: chatId })
      .eq('id', userId);

    // Send confirmation
    await sendTelegramMessage(chatId, '🙏 Hare Krishna! Telegram linked successfully. You will receive reminders and reports here.');
  }

  return Response.json({ ok: true });
}
```

**Step 9.4 — Telegram helper (`lib/telegram.ts`)**
```typescript
export async function sendTelegramMessage(chatId: number | bigint, text: string) {
  const response = await fetch(
    `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
    }
  );
  return response.json();
}
```

---

### Phase 10 — Vercel Cron Jobs (Reminders & Reports)

**Step 10.1 — Daily reminder cron (`/api/cron/daily-reminder/route.ts`)**

Runs every day at 9:00 PM (21:00 UTC+5:30 = 15:30 UTC).

Logic:
1. Verify the `Authorization: Bearer <CRON_SECRET>` header (Vercel sends this automatically).
2. Get today's date.
3. Query all `account_approved = true` users who have no entry in `sadhana_logs` for today.
4. For each such user, if `telegram_chat_id` is set, send: *"🔔 Hare Krishna [name]! You haven't filled today's Sadhana yet. Please fill it here: [APP_URL]/dashboard"*

**Step 10.2 — Weekly report cron (`/api/cron/weekly-report/route.ts`)**

Runs every Sunday at 8:00 PM (20:00 UTC+5:30 = 14:30 UTC).

Logic:
1. Verify cron secret.
2. For each approved user:
   a. Fetch their last 7 `sadhana_logs` entries.
   b. Format a readable summary.
   c. Fetch their assigned counsellors' `telegram_chat_id` values.
   d. Send the report to each counsellor's Telegram.
   e. Optionally generate a PDF with `pdf-lib` and send as a document.

**Sample report message format:**
```
📋 7-Day Sadhana Report — Raju
Period: Dec 6–12, 2026

Date        | Chanting | Wake-up    | Reading
------------|----------|------------|--------
Dec 6 (Sat) | 16 Rounds| 4:00–4:30  | 30 Mins
Dec 7 (Sun) | 16 Rounds| Before 4   | 60+ Mins
Dec 8 (Mon) | ❌ MISSED |            |
Dec 9 (Tue) | 12 Rounds| 4:30–5:00  | 15 Mins
Dec 10 (Wed)| 16 Rounds| 4:00–4:30  | 30 Mins
Dec 11 (Thu)| 8 Rounds | 4:30–5:00  | 0 Mins
Dec 12 (Fri)| 16 Rounds| 4:00–4:30  | 30 Mins

Days Filled: 6/7 | Avg Chanting: 14 Rounds
```

**Step 10.3 — `vercel.json` cron configuration**
```json
{
  "crons": [
    {
      "path": "/api/cron/daily-reminder",
      "schedule": "30 15 * * *"
    },
    {
      "path": "/api/cron/weekly-report",
      "schedule": "30 14 * * 0"
    }
  ]
}
```
> Cron expressions are in UTC. Adjust the offset for Indian Standard Time (UTC+5:30).
> `30 15 * * *` = 9:00 PM IST daily.
> `30 14 * * 0` = 8:00 PM IST every Sunday.

Secure cron endpoints by checking the header in each route:
```typescript
export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  // ... rest of cron logic
}
```

---

### Phase 11 — Deploy to Vercel

**Step 11.1 — Push all code to GitHub**
```bash
git add .
git commit -m "Complete SadhnaApp implementation"
git push origin main
```

**Step 11.2 — Import project on Vercel**
1. Go to [vercel.com/new](https://vercel.com/new).
2. Click **Import Git Repository** → select `sadhnaapp`.
3. Framework: **Next.js** (auto-detected).
4. Click **Deploy** (first deploy will fail without env vars — that's fine).

**Step 11.3 — Add environment variables on Vercel**
1. Go to your project → **Settings → Environment Variables**.
2. Add every variable from `.env.local` (use the actual production values):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_ADMIN_CHAT_ID`
   - `NEXT_PUBLIC_APP_URL` → set to your Vercel URL (e.g., `https://sadhnaapp.vercel.app`)
   - `CRON_SECRET`
   - `JWT_SECRET` → generate with: `openssl rand -base64 32`

**Step 11.4 — Redeploy**
1. After adding env vars, go to **Deployments** → click **Redeploy** on the latest deployment.
2. Visit your Vercel URL — the app should load.

**Step 11.5 — Register the Telegram webhook**
```
https://api.telegram.org/bot<YOUR_TOKEN>/setWebhook?url=https://sadhnaapp.vercel.app/api/telegram/connect
```
Open this URL in a browser once. You should see `{"ok":true,"result":true}`.

**Step 11.6 — Create the first admin account**
1. Open `https://sadhnaapp.vercel.app/register`.
2. Register with username `admin` and a secure password.
3. In Supabase SQL Editor, manually set:
   ```sql
   UPDATE users SET is_admin = true, is_counsellor = true, account_approved = true
   WHERE username = 'admin';
   ```

---

## 8. Vercel Configuration

Full `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/cron/daily-reminder",
      "schedule": "30 15 * * *"
    },
    {
      "path": "/api/cron/weekly-report",
      "schedule": "30 14 * * 0"
    }
  ],
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" }
      ]
    }
  ]
}
```

---

## 9. Environment Variables

| Variable | Where Used | Example |
|----------|-----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + Server | `https://abc.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser + Server | `eyJh...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only | `eyJh...` |
| `TELEGRAM_BOT_TOKEN` | Server only | `7123...AAF` |
| `TELEGRAM_ADMIN_CHAT_ID` | Server only | `123456789` |
| `NEXT_PUBLIC_APP_URL` | Browser + Server | `https://sadhnaapp.vercel.app` |
| `CRON_SECRET` | Server only | `random-32-char-string` |
| `JWT_SECRET` | Server only | `random-32-char-string` |

> Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser. Never put secrets in those.

---

## 10. Key Screens & UI Flow

```
Open URL
   │
   ├─ Not logged in? ──► /login  ──► /register (new user)
   │
   └─ Logged in
         │
         ├─ account_approved = false ──► /dashboard/pending
         │                               (auto-refresh, waiting for approvals)
         │
         └─ account_approved = true
               │
               ├─ is_admin = true  ──► /admin  (full control panel)
               │
               ├─ is_counsellor = true ──► /dashboard (with Mentees tab)
               │
               └─ regular user ──► /dashboard (Sadhana form + 7-day grid)
```

---

## 11. Security Checklist

- [x] Passwords hashed with `bcryptjs` (cost factor 10+), never stored in plain text.
- [x] JWT stored in **HttpOnly, Secure, SameSite=Strict** cookie — not in localStorage.
- [x] `SUPABASE_SERVICE_ROLE_KEY` used only on the server, never sent to the browser.
- [x] Row-Level Security (RLS) enabled on all tables — users cannot query other users' data directly.
- [x] Cron endpoints protected with a `CRON_SECRET` Bearer token.
- [x] Admin routes protected in `middleware.ts` — non-admins are redirected.
- [x] Counsellor circular dependency check prevents hierarchy loops.
- [x] Input validation on all API routes (username length, max 2 counsellors, etc.).
- [x] Rate limiting: consider adding [Upstash Rate Limiting](https://upstash.com/) on `/api/auth/*` for brute-force protection (free tier available).

---

## 12. Additional Enhancements (Recommended)

| Feature | Implementation | Priority |
|---------|---------------|----------|
| **Streak counter** | Count consecutive days filled; display on dashboard. | High |
| **PWA (Add to Home Screen)** | Add a `manifest.json` and service worker. Makes the app feel native on mobile. | High |
| **Push notifications** (web) | Use Web Push API as a backup to Telegram for in-browser reminders. | Medium |
| **Dark mode** | Tailwind's `dark:` classes — toggle saved in localStorage. | Medium |
| **Missed days catch-up** | Allow filling up to 2 days back (not just yesterday). | Medium |
| **Counsellor can add notes** | Add a `counsellor_notes` field on `sadhana_logs` for counsellor feedback. | Medium |
| **Export to CSV/PDF** | Admin can export any user's full log history. | Low |
| **Email fallback** | For users without Telegram, send reminders via Supabase's built-in email (free tier). | Low |
| **Activity heatmap** | GitHub-style calendar showing daily completions over the year. | Low |
| **Multilingual support** | Add Hindi/Sanskrit labels for Sadhana activities using `next-intl`. | Low |

---

## 13. Free Tier Limits Reference

| Service | Free Limit | Your Usage |
|---------|-----------|-----------|
| **Vercel** | 100 GB bandwidth/month, 6,000 Function invocations/day, 2 Cron jobs | Well within limits for ~100 users |
| **Supabase** | 500 MB database, 1 GB file storage, 50,000 MAU | Plenty for the app scale |
| **Telegram Bot API** | Unlimited messages | No limits for this use case |

> At roughly 100 active users submitting daily, you will use approximately **~2 MB/month** of Supabase storage and well under 1,000 function invocations/day on Vercel — both far inside the free tier.

---

## Quick Start Checklist

```
[ ] 1. Create GitHub repo
[ ] 2. Create Supabase project → run SQL schema + seed
[ ] 3. Create Telegram bot via @BotFather → save token
[ ] 4. Create Vercel account → link to GitHub repo
[ ] 5. Run: npx create-next-app sadhnaapp --typescript --tailwind --app
[ ] 6. Install dependencies (supabase-js, bcryptjs, jsonwebtoken, pdf-lib, date-fns)
[ ] 7. Create .env.local with all credentials
[ ] 8. Build Phase 3: Auth (register + login APIs + middleware)
[ ] 9. Build Phase 4: Approval flow
[ ] 10. Build Phase 5: Sadhana form + submit API
[ ] 11. Build Phase 6: User dashboard
[ ] 12. Build Phase 7: Counsellor dashboard
[ ] 13. Build Phase 8: Admin dashboard (4 tabs)
[ ] 14. Build Phase 9: Telegram bot webhook + sendMessage helper
[ ] 15. Build Phase 10: Cron routes (daily reminder + weekly report)
[ ] 16. Add vercel.json with cron schedule
[ ] 17. Push to GitHub → Vercel auto-deploys
[ ] 18. Add env vars on Vercel → Redeploy
[ ] 19. Set Telegram webhook to production URL
[ ] 20. Manually set first admin in Supabase SQL Editor
[ ] 21. Test full flow: register → approve → fill sadhana → check Telegram
```

---

*Document generated for SadhnaApp — based on requirements in `SadhnaApp.docx`.*
*Stack: Next.js 14 · Vercel · Supabase · Telegram Bot API · Tailwind CSS*
