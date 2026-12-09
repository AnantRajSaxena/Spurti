-- Spurti PostgreSQL Schema (Supabase-compatible)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS students (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  alternate_email TEXT NOT NULL DEFAULT '',
  internship_start_date TIMESTAMPTZ NOT NULL,
  internship_end_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active',
  excused_at TIMESTAMPTZ,
  excused_reason TEXT NOT NULL DEFAULT '',
  total_sp DOUBLE PRECISION NOT NULL DEFAULT 100,
  highest_sp_ever DOUBLE PRECISION NOT NULL DEFAULT 100,
  level INTEGER NOT NULL DEFAULT 1,
  trophy_league TEXT NOT NULL DEFAULT 'Bronze II',
  legend_badge_unlocked BOOLEAN NOT NULL DEFAULT FALSE,
  leaderboard_group TEXT NOT NULL DEFAULT '',
  survey_completed BOOLEAN NOT NULL DEFAULT FALSE,
  survey_completed_at TIMESTAMPTZ,
  poll2_completed BOOLEAN NOT NULL DEFAULT FALSE,
  poll2_completed_at TIMESTAMPTZ,
  poll3_completed BOOLEAN NOT NULL DEFAULT FALSE,
  poll3_completed_at TIMESTAMPTZ,
  achievements_seen_at TIMESTAMPTZ,
  consent_version TEXT NOT NULL DEFAULT '',
  consent_decided_at TIMESTAMPTZ,
  e2_arm TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_students_name ON students (name);
CREATE INDEX IF NOT EXISTS idx_students_alt_email ON students (alternate_email);
CREATE INDEX IF NOT EXISTS idx_students_status ON students (status);
CREATE INDEX IF NOT EXISTS idx_students_total_sp ON students (total_sp DESC);
CREATE INDEX IF NOT EXISTS idx_students_group ON students (leaderboard_group);

CREATE TABLE IF NOT EXISTS sp_transactions (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  student_id TEXT REFERENCES students(_id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  session_label TEXT NOT NULL DEFAULT '',
  delta_mode TEXT NOT NULL DEFAULT 'absolute',
  delta_value DOUBLE PRECISION NOT NULL,
  applied_delta DOUBLE PRECISION NOT NULL,
  balance_after DOUBLE PRECISION NOT NULL,
  reason TEXT NOT NULL,
  date_time TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sp_tx_email_dt ON sp_transactions (email, date_time, created_at);
CREATE INDEX IF NOT EXISTS idx_sp_tx_sid_cat ON sp_transactions (student_id, category);
CREATE INDEX IF NOT EXISTS idx_sp_tx_dt ON sp_transactions (date_time);

CREATE TABLE IF NOT EXISTS sessions (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  label TEXT NOT NULL UNIQUE,
  date TIMESTAMPTZ NOT NULL,
  start_date_time TIMESTAMPTZ,
  end_date_time TIMESTAMPTZ NOT NULL,
  total_minutes DOUBLE PRECISION NOT NULL,
  type TEXT NOT NULL DEFAULT '',
  attendance_file TEXT NOT NULL DEFAULT '',
  poll_file TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_end_dt ON sessions (end_date_time);

CREATE TABLE IF NOT EXISTS attendance_records (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  student_id TEXT REFERENCES students(_id) ON DELETE SET NULL,
  session_label TEXT NOT NULL,
  attended_minutes DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_session_minutes DOUBLE PRECISION NOT NULL,
  attendance_percentage DOUBLE PRECISION NOT NULL DEFAULT 0,
  qualified BOOLEAN NOT NULL DEFAULT FALSE,
  transaction_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (email, session_label)
);
CREATE INDEX IF NOT EXISTS idx_att_email ON attendance_records (email);
CREATE INDEX IF NOT EXISTS idx_att_label ON attendance_records (session_label);

CREATE TABLE IF NOT EXISTS poll_records (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  student_id TEXT REFERENCES students(_id) ON DELETE SET NULL,
  session_label TEXT NOT NULL,
  total_questions INTEGER NOT NULL DEFAULT 0,
  attempted_questions INTEGER NOT NULL DEFAULT 0,
  missed_questions INTEGER NOT NULL DEFAULT 0,
  responses JSONB NOT NULL DEFAULT '[]'::jsonb,
  transaction_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (email, session_label)
);
CREATE INDEX IF NOT EXISTS idx_poll_email ON poll_records (email);

CREATE TABLE IF NOT EXISTS leaderboard_snapshots (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  board_key TEXT NOT NULL UNIQUE,
  "window" TEXT NOT NULL,
  category TEXT NOT NULL,
  scope TEXT NOT NULL,
  "group" TEXT,
  week_start TIMESTAMPTZ,
  week_label TEXT NOT NULL DEFAULT '',
  built_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  rows JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS board_reigns (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  board TEXT NOT NULL,
  student_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  "from" TIMESTAMPTZ NOT NULL,
  "to" TIMESTAMPTZ,
  sp DOUBLE PRECISION NOT NULL DEFAULT 0,
  peak_sp DOUBLE PRECISION NOT NULL DEFAULT 0,
  awarded BOOLEAN NOT NULL DEFAULT FALSE,
  ach_id TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_board_reigns_open ON board_reigns (board, "to");
CREATE INDEX IF NOT EXISTS idx_board_reigns_awarded ON board_reigns (awarded);

CREATE TABLE IF NOT EXISTS achievements (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  student_id TEXT NOT NULL,
  ach_id TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'rank',
  board TEXT NOT NULL DEFAULT '',
  place INTEGER NOT NULL DEFAULT 0,
  icon TEXT NOT NULL DEFAULT '🏆',
  title TEXT NOT NULL,
  period TEXT NOT NULL DEFAULT '',
  period_key TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  verify_id TEXT,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, ach_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_achievements_verify_id_unique ON achievements (verify_id) WHERE verify_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_achievements_sid ON achievements (student_id);

CREATE TABLE IF NOT EXISTS achievement_views (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  verify_id TEXT NOT NULL,
  ach_id TEXT NOT NULL DEFAULT '',
  student_id TEXT NOT NULL DEFAULT '',
  board TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT '',
  found BOOLEAN NOT NULL DEFAULT TRUE,
  ref TEXT NOT NULL DEFAULT '',
  ua_family TEXT NOT NULL DEFAULT 'other',
  bot BOOLEAN NOT NULL DEFAULT FALSE,
  viewer_day TEXT NOT NULL DEFAULT '',
  at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ach_views_verify ON achievement_views (verify_id);

CREATE TABLE IF NOT EXISTS share_events (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  student_id TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '',
  ach_id TEXT NOT NULL,
  verify_id TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL DEFAULT '',
  board TEXT NOT NULL DEFAULT '',
  place INTEGER NOT NULL DEFAULT 0,
  period TEXT NOT NULL DEFAULT '',
  period_key TEXT NOT NULL DEFAULT '',
  earned_at TIMESTAMPTZ,
  caption_edited BOOLEAN NOT NULL DEFAULT FALSE,
  caption_chars INTEGER NOT NULL DEFAULT 0,
  platform TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_share_events_board_at ON share_events (board, at DESC);

CREATE TABLE IF NOT EXISTS announcements (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  posted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  audience JSONB NOT NULL DEFAULT '[]'::jsonb,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_announcements_active_posted ON announcements (active, posted_at DESC);

CREATE TABLE IF NOT EXISTS announcement_acks (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  announcement_id TEXT NOT NULL REFERENCES announcements(_id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  acked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (announcement_id, email)
);
CREATE INDEX IF NOT EXISTS idx_ann_acks_email ON announcement_acks (email);

CREATE TABLE IF NOT EXISTS commitments (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  type TEXT NOT NULL,
  stake DOUBLE PRECISION NOT NULL,
  multiplier DOUBLE PRECISION NOT NULL,
  potential_win DOUBLE PRECISION NOT NULL,
  potential_loss DOUBLE PRECISION NOT NULL,
  reserved DOUBLE PRECISION NOT NULL DEFAULT 0,
  debited BOOLEAN NOT NULL DEFAULT FALSE,
  deadline TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  result_delta DOUBLE PRECISION NOT NULL DEFAULT 0,
  settled_at TIMESTAMPTZ,
  label TEXT NOT NULL DEFAULT '',
  course TEXT NOT NULL DEFAULT '',
  goal_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  baseline_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  tier TEXT NOT NULL DEFAULT '',
  tier_floor DOUBLE PRECISION NOT NULL DEFAULT 0,
  sessions_target INTEGER NOT NULL DEFAULT 0,
  week_start TIMESTAMPTZ,
  week_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_commitments_lookup ON commitments (email, type, status);

CREATE TABLE IF NOT EXISTS journey_plans (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  standup_by TIMESTAMPTZ,
  vibe_by TIMESTAMPTZ,
  spa_by TIMESTAMPTZ,
  project_by TIMESTAMPTZ,
  at_set JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS spa_progresses (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  activity TEXT NOT NULL DEFAULT 'Activity 1: Linear Algebra',
  learn_validated INTEGER NOT NULL DEFAULT 0,
  teach_validated INTEGER NOT NULL DEFAULT 0,
  learn_credited INTEGER NOT NULL DEFAULT 0,
  teach_credited INTEGER NOT NULL DEFAULT 0,
  audit_fail BOOLEAN NOT NULL DEFAULT FALSE,
  fraud BOOLEAN NOT NULL DEFAULT FALSE,
  audit_penalty_applied BOOLEAN NOT NULL DEFAULT FALSE,
  fraud_penalty_applied BOOLEAN NOT NULL DEFAULT FALSE,
  penalty_applied DOUBLE PRECISION NOT NULL DEFAULT 0,
  penalty_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vibe_progresses (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  course TEXT NOT NULL,
  pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  week_hours DOUBLE PRECISION NOT NULL DEFAULT 0,
  prior_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (email, course)
);

CREATE TABLE IF NOT EXISTS trajectory_snapshots (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  key TEXT NOT NULL UNIQUE DEFAULT 'latest',
  weeks INTEGER NOT NULL DEFAULT 10,
  cohort JSONB NOT NULL DEFAULT '[]'::jsonb,
  groups JSONB NOT NULL DEFAULT '{}'::jsonb,
  group_labels JSONB NOT NULL DEFAULT '{}'::jsonb,
  computed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS e2_card_events (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  arm TEXT NOT NULL,
  event TEXT NOT NULL,
  phase TEXT NOT NULL DEFAULT '',
  value TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_e2_events_lookup ON e2_card_events (email, event, created_at);

CREATE TABLE IF NOT EXISTS research_consents (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  student_id TEXT NOT NULL REFERENCES students(_id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  version TEXT NOT NULL,
  records BOOLEAN NOT NULL,
  surveys BOOLEAN NOT NULL,
  quotations BOOLEAN NOT NULL,
  opted_out BOOLEAN NOT NULL,
  decided_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_research_consents_sid ON research_consents (student_id, decided_at DESC);

CREATE TABLE IF NOT EXISTS session_events (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  event TEXT NOT NULL,
  page TEXT NOT NULL,
  record_viewed TEXT NOT NULL DEFAULT '',
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_session_events_ts ON session_events (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_session_events_email_ts ON session_events (email, timestamp DESC);

CREATE TABLE IF NOT EXISTS standup_waivers (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  minutes_at_waiver DOUBLE PRECISION,
  waived_from TIMESTAMPTZ,
  reason TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS act_vibe_progress (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL,
  course_key TEXT NOT NULL,
  completion_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
  finished BOOLEAN NOT NULL DEFAULT FALSE,
  exempt BOOLEAN NOT NULL DEFAULT FALSE,
  mirrored_at TIMESTAMPTZ,
  UNIQUE (email, course_key)
);
CREATE INDEX IF NOT EXISTS idx_act_vibe_email ON act_vibe_progress (email);

CREATE TABLE IF NOT EXISTS act_pull_requests (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  branch_or_pr_links TEXT NOT NULL DEFAULT '',
  mirrored_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS act_pr_reviews (
  _id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  review_status TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  resubmission_count INTEGER NOT NULL DEFAULT 0
);
