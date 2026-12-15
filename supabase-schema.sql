-- =============================================
-- SADHNAAPP — Supabase Database Schema
-- Run this in Supabase SQL Editor
-- =============================================

-- TABLE 1: Users
CREATE TABLE IF NOT EXISTS users (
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
CREATE TABLE IF NOT EXISTS counsellor_assignments (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mentee_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  counsellor_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  counsellor_approved BOOLEAN DEFAULT false NOT NULL,
  admin_approved      BOOLEAN DEFAULT false NOT NULL,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(mentee_id, counsellor_id)
);

-- TABLE 3: Activity Options (admin-managed dropdowns)
CREATE TABLE IF NOT EXISTS activity_options (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category     TEXT NOT NULL,
  option_value TEXT NOT NULL,
  sort_order   INT DEFAULT 0,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- TABLE 4: Sadhana Logs (daily entries)
CREATE TABLE IF NOT EXISTS sadhana_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  log_date      DATE NOT NULL,
  selected_data JSONB NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, log_date)
);

-- =============================================
-- INDEXES for performance
-- =============================================
CREATE INDEX IF NOT EXISTS idx_sadhana_logs_user_date ON sadhana_logs(user_id, log_date DESC);
CREATE INDEX IF NOT EXISTS idx_assignments_mentee ON counsellor_assignments(mentee_id);
CREATE INDEX IF NOT EXISTS idx_assignments_counsellor ON counsellor_assignments(counsellor_id);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_activity_options_category ON activity_options(category, sort_order);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE sadhana_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE counsellor_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_options ENABLE ROW LEVEL SECURITY;

-- Users: anyone can read (needed for counsellor dropdown), only own row for write
CREATE POLICY "Public read users basic info" ON users
  FOR SELECT USING (true);

CREATE POLICY "Users update own row" ON users
  FOR UPDATE USING (auth.uid()::text = id::text);

-- Sadhana logs: own logs + counsellor can read mentee logs + admin reads all
CREATE POLICY "Users see own logs" ON sadhana_logs
  FOR ALL USING (auth.uid()::text = user_id::text);

CREATE POLICY "Counsellors read mentee logs" ON sadhana_logs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM counsellor_assignments ca
      WHERE ca.counsellor_id::text = auth.uid()::text
        AND ca.mentee_id = sadhana_logs.user_id
        AND ca.counsellor_approved = true
        AND ca.admin_approved = true
    )
  );

-- Counsellor assignments: parties can see their own assignments
CREATE POLICY "Parties see own assignments" ON counsellor_assignments
  FOR SELECT USING (
    mentee_id::text = auth.uid()::text OR counsellor_id::text = auth.uid()::text
  );

-- Activity options: readable by all authenticated users
CREATE POLICY "Anyone reads activity options" ON activity_options
  FOR SELECT USING (true);

-- =============================================
-- DEFAULT DROPDOWN SEED DATA
-- =============================================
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
  ('Seva / Service',     'None',               4)
ON CONFLICT DO NOTHING;

-- =============================================
-- CREATE FIRST ADMIN (run AFTER first registration)
-- Replace 'admin' with your actual admin username
-- =============================================
-- UPDATE users
-- SET is_admin = true, is_counsellor = true, account_approved = true
-- WHERE username = 'admin';
