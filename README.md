# 🕉️ SadhnaApp

A beautiful, full-stack spiritual practice (Sadhana) tracking web app for devotees. Built with **Next.js 14**, **Supabase**, and **Telegram Bot API** — deployed on **Vercel for free**.

---

## ✨ Features

- **Zero-typing form** — All daily entries via dropdowns
- **Counsellor hierarchy** — Dual role (user + counsellor simultaneously)
- **Two-step approval** — Both counsellor and admin must approve before access
- **Telegram automation** — Daily reminders at 9 PM + weekly 7-day reports
- **Admin dashboard** — Live monitor, user management, dropdown editor
- **Beautiful UI** — Dark spiritual theme with saffron/gold accents

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/YOUR_USERNAME/sadhnaapp.git
cd sadhnaapp
npm install
```

### 2. Supabase Setup

1. Create a free project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** → paste contents of `supabase-schema.sql` → Run
3. Copy your **Project URL**, **anon key**, and **service_role key** from Project Settings → API

### 3. Telegram Bot

1. Open Telegram → message `@BotFather`
2. Send `/newbot` → follow prompts → copy the **Bot Token**
3. Find your personal **Chat ID** (message `@userinfobot`)

### 4. Environment Variables

```bash
cp .env.local.example .env.local
# Edit .env.local with your actual values
```

### 5. Run Locally

```bash
npm run dev
# Open http://localhost:3000
```

### 6. Create First Admin

1. Register at `http://localhost:3000/register` with username `admin`
2. In Supabase SQL Editor, run:

```sql
UPDATE users
SET is_admin = true, is_counsellor = true, account_approved = true
WHERE username = 'admin';
```

3. Log out and log back in

---

## 📦 Deploy to Vercel

```bash
# 1. Push to GitHub
git add . && git commit -m "Initial deploy" && git push

# 2. Import on Vercel
# vercel.com/new → Import repo → Deploy

# 3. Add all environment variables in Vercel Project Settings → Environment Variables

# 4. Redeploy after adding env vars

# 5. Set Telegram webhook (replace with your actual values):
# https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://YOUR_APP.vercel.app/api/telegram/connect

# 6. Promote first admin in Supabase SQL Editor (see step above)
```

---

## 🗂️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend + API | Next.js 14 (App Router) |
| Hosting | Vercel (Free) |
| Database + Auth | Supabase (Free) |
| Messaging | Telegram Bot API (Free) |
| Styling | Tailwind CSS |

---

## 📁 Project Structure

```
app/
├── (auth)/login          → Login page
├── (auth)/register       → Registration page  
├── dashboard/            → User Sadhana form + history
├── dashboard/pending     → Waiting for approval screen
├── counsellor/           → Counsellor dashboard
├── admin/                → Admin overview
├── admin/users/          → User management
├── admin/monitor/        → Live Sadhana monitor
├── admin/options/        → Dropdown manager
└── api/                  → All API routes
components/               → Navbar, SadhanaForm, WeekGrid, etc.
lib/                      → Supabase, auth, Telegram helpers
```

---

## 🔐 Roles

| Role | Access |
|------|--------|
| **User** | Fill daily Sadhana form, view personal history |
| **Counsellor** | All user access + approve mentees + view mentee logs |
| **Admin** | Everything — manage all users, see all data, edit dropdowns |

---

## 🕐 Cron Schedule (IST)

| Task | Time |
|------|------|
| Daily Reminder | Every day at 9:00 PM IST |
| Weekly Report | Every Sunday at 8:00 PM IST |

---

🙏 *Hare Krishna, Hare Krishna, Krishna Krishna, Hare Hare*
