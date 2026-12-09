/**
 * sync-levels.cjs — Spurti Levels & Trophy Leagues backfill + sync (PostgreSQL / Supabase).
 *
 * IDEMPOTENT. Never lowers highestSpEver. Updates only derived fields on students.
 *
 * USAGE
 *   node sync-levels.cjs
 *   DEMO=1 node sync-levels.cjs
 */
require('dotenv').config();
const { Client } = require('pg');

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('DATABASE_URL is not set in .env');
  process.exit(1);
}
const DEMO = process.env.DEMO === '1';

const LEAGUE_BANDS = [
  [1500, Infinity, 'Legend'], [1400, 1499, 'Diamond I'], [1300, 1399, 'Diamond II'],
  [1200, 1299, 'Diamond III'], [1100, 1199, 'Platinum I'], [1000, 1099, 'Platinum II'],
  [900, 999, 'Platinum III'], [800, 899, 'Gold I'], [700, 799, 'Gold II'],
  [600, 699, 'Gold III'], [500, 599, 'Silver I'], [400, 499, 'Silver II'],
  [300, 399, 'Silver III'], [200, 299, 'Bronze I'], [100, 199, 'Bronze II'], [0, 99, 'Bronze III'],
];
const leagueBand = (sp) => { sp = Math.max(0, Number(sp) || 0); for (const [lo, hi, n] of LEAGUE_BANDS) if (sp >= lo && sp <= hi) return n; return 'Bronze III'; };
const levelFor = (h) => Math.floor(Math.max(0, Number(h) || 0) / 100);
const legendBadge = (h) => (Number(h) || 0) >= 1500;
function leaderboardGroup(date) {
  if (!date) return '';
  const d = new Date(date); if (isNaN(d.getTime())) return '';
  const y = d.getUTCFullYear(), m = d.getUTCMonth(), day = d.getUTCDate(), mm = String(m + 1).padStart(2, '0');
  if (day <= 15) return `${y}-${mm}-01_to_${y}-${mm}-15`;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return `${y}-${mm}-16_to_${y}-${mm}-${String(last).padStart(2, '0')}`;
}

(async () => {
  const ssl = (!/localhost|127\.0\.0\.1/.test(DATABASE_URL) || /sslmode=require/i.test(DATABASE_URL))
    ? { rejectUnauthorized: false }
    : false;
  const c = new Client({ connectionString: DATABASE_URL, ssl });
  await c.connect();
  console.log('sync-levels -> Supabase Postgres');

  const maxRes = await c.query('SELECT email, MAX(balance_after) AS max_bal FROM sp_transactions GROUP BY email');
  const maxByEmail = new Map(maxRes.rows.map((r) => [r.email, Number(r.max_bal) || 0]));

  const stuRes = await c.query('SELECT _id, email, total_sp, highest_sp_ever, internship_start_date FROM students');
  let modified = 0;
  for (const s of stuRes.rows) {
    const high = Math.max(Number(s.highest_sp_ever) || 0, maxByEmail.get(s.email) || 0, Number(s.total_sp) || 0);
    await c.query(
      `UPDATE students SET highest_sp_ever = $1, level = $2, trophy_league = $3, legend_badge_unlocked = $4, leaderboard_group = $5, updated_at = NOW() WHERE _id = $6`,
      [high, levelFor(high), leagueBand(s.total_sp), legendBadge(high), leaderboardGroup(s.internship_start_date), s._id]
    );
    modified++;
  }
  console.log(`students processed: ${stuRes.rows.length}, updated: ${modified}`);

  if (DEMO) {
    const email = 'demo.legend@samagama.in';
    const start = new Date('2026-06-04T03:30:00.000Z');
    const high = 1620;
    await c.query('DELETE FROM sp_transactions WHERE email = $1', [email]);
    await c.query('DELETE FROM students WHERE email = $1', [email]);
    const ins = await c.query(
      `INSERT INTO students (name, email, alternate_email, internship_start_date, status, total_sp, highest_sp_ever, level, trophy_league, legend_badge_unlocked, leaderboard_group)
       VALUES ($1, $2, '', $3, 'active', $4, $5, $6, $7, $8, $9) RETURNING _id`,
      ['Demo Legend (test)', email, start, high, high, levelFor(high), leagueBand(high), legendBadge(high), leaderboardGroup(start)]
    );
    const sid = ins.rows[0]._id;
    await c.query(
      `INSERT INTO sp_transactions (email, student_id, category, session_label, delta_mode, delta_value, applied_delta, balance_after, reason, date_time)
       VALUES ($1, $2, 'initial', '', 'absolute', 100, 100, 100, 'Initial Spurti Points credited by system on onboarding.', $3),
              ($1, $2, 'manual', '', 'absolute', 1520, 1520, 1620, 'Demo award to showcase Legend tier rendering.', $4)`,
      [email, sid, start, new Date('2026-06-20T09:00:00.000Z')]
    );
    console.log(`DEMO student upserted: ${email} (SP ${high}, Level ${levelFor(high)}, Legend)`);
  }

  await c.end();
})().catch((e) => { console.error('FAILED:', e); process.exit(1); });
