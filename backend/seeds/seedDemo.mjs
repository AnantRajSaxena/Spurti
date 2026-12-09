// Seeds a rich presentation/demo dataset into the configured database (Supabase Postgres).
// Guarded by DEMO=1 (or --force) so it never wipes a production database accidentally.
import 'dotenv/config';
import { connectDb, closeDb } from '../database/connect.js';
import Student from '../models/Student.js';
import Session from '../models/Session.js';
import SPTransaction from '../models/SPTransaction.js';
import AttendanceRecord from '../models/AttendanceRecord.js';
import PollRecord from '../models/PollRecord.js';
import Achievement, { newVerifyId } from '../models/Achievement.js';
import ShareEvent from '../models/ShareEvent.js';
import AchievementView from '../models/AchievementView.js';
import SpaProgress from '../models/SpaProgress.js';
import VibeProgress from '../models/VibeProgress.js';
import JourneyPlan from '../models/JourneyPlan.js';
import SessionEvent from '../models/SessionEvent.js';
import Commitment from '../models/Commitment.js';
import BoardReign from '../models/BoardReign.js';
import LeaderboardSnapshot from '../models/LeaderboardSnapshot.js';
import TrajectorySnapshot from '../models/TrajectorySnapshot.js';
import ResearchConsent from '../models/ResearchConsent.js';
import E2CardEvent from '../models/E2CardEvent.js';
import StandupWaiver from '../models/StandupWaiver.js';
import Announcement from '../models/Announcement.js';
import AnnouncementAck from '../models/AnnouncementAck.js';
import { ActVibeProgress, ActPullRequest, ActPrReview } from '../models/ActMirrors.js';
import { leagueBand, levelFor, legendBadge, leaderboardGroup } from '../services/levels.js';

if (process.env.DEMO !== '1' && !process.argv.includes('--force')) {
  console.error('refusing: set DEMO=1 in .env (or pass --force) to seed demo data');
  process.exit(1);
}

await connectDb();

// Wipe demo tables in dependency-safe order
await Promise.all([
  ShareEvent.deleteMany({}),
  AchievementView.deleteMany({}),
  Achievement.deleteMany({}),
  SPTransaction.deleteMany({}),
  AttendanceRecord.deleteMany({}),
  PollRecord.deleteMany({}),
  Session.deleteMany({}),
  SpaProgress.deleteMany({}),
  VibeProgress.deleteMany({}),
  JourneyPlan.deleteMany({}),
  SessionEvent.deleteMany({}),
  Commitment.deleteMany({}),
  BoardReign.deleteMany({}),
  LeaderboardSnapshot.deleteMany({}),
  TrajectorySnapshot.deleteMany({}),
  ResearchConsent.deleteMany({}),
  E2CardEvent.deleteMany({}),
  StandupWaiver.deleteMany({}),
  AnnouncementAck.deleteMany({}),
  ActVibeProgress.deleteMany({}),
  ActPullRequest.deleteMany({}),
  ActPrReview.deleteMany({})
]);
await Announcement.deleteMany({});
await Student.deleteMany({});

const DAY = 86400000;
const now = new Date();
const daysAgo = (n, hour = 14) => {
  const d = new Date(now.getTime() - n * DAY);
  d.setUTCHours(hour, 30, 0, 0);
  return d;
};
const daysAhead = (n) => new Date(now.getTime() + n * DAY);

// 20-student cohort across 3 onboarding groups (satisfies >=15 trajectory threshold)
const ROSTER = [
  ['Priya Sharma',       'priya.demo@example.com',    65, 1680, 1680, 'active'],
  ['Arjun Mehta',        'arjun.demo@example.com',    40, 1460, 1460, 'active'], // 16 Jul+ eligible for ViBe Commitments
  ['Ananya Iyer',        'ananya.demo@example.com',   65, 1820, 1820, 'active'],
  ['Rohan Verma',        'rohan.demo@example.com',    65, 1540, 1540, 'active'],
  ['Sneha Nair',         'sneha.demo@example.com',    52, 1390, 1390, 'active'],
  ['Kabir Kulkarni',     'kabir.demo@example.com',    52, 1310, 1310, 'active'],
  ['Diya Patel',         'diya.demo@example.com',     40, 1260, 1260, 'active'],
  ['Vikramaditya Rao',   'vikram.demo@example.com',   65, 1180, 1210, 'active'],
  ['Meera Krishnan',     'meera.demo@example.com',    40, 1120, 1120, 'active'],
  ['Aditya Joshi',       'aditya.demo@example.com',   52, 1050, 1050, 'active'],
  ['Ishita Sen',         'ishita.demo@example.com',   65,  980,  980, 'active'],
  ['Siddharth Malhotra', 'siddharth.demo@example.com',40,  910,  910, 'active'],
  ['Kavya Deshmukh',     'kavya.demo@example.com',    52,  845,  845, 'active'],
  ['Nikhil Bansal',      'nikhil.demo@example.com',   40,  770,  770, 'active'],
  ['Tanvi Agarwal',      'tanvi.demo@example.com',    65,  720,  720, 'active'],
  ['Pranav Chatterjee',  'pranav.demo@example.com',   52,  660,  660, 'active'],
  ['Riya Kapoor',        'riya.demo@example.com',     40,  590,  590, 'active'],
  ['Harshvardhan Singh', 'harsh.demo@example.com',    65,  520,  520, 'active'],
  ['Neha Gupta',         'neha.demo@example.com',     52,  430,  430, 'active'],
  ['Karan Malhotra',     'karan.demo@example.com',    40,  310,  310, 'excused']
];

// Map offset buckets to realistic 2026 cohort dates (so eligibility cutoff 2026-07-16 applies to Arjun etc.)
function startDateFor(bucket) {
  if (bucket >= 65) return new Date('2026-05-15T03:30:00.000Z');
  if (bucket >= 52) return new Date('2026-06-04T03:30:00.000Z');
  return new Date('2026-07-16T03:30:00.000Z');
}

const students = [];
for (let i = 0; i < ROSTER.length; i++) {
  const [name, email, bucket, totalSp, highestSpEver, status] = ROSTER[i];
  const start = startDateFor(bucket);
  const s = await Student.create({
    name,
    email,
    status,
    excusedAt: status === 'excused' ? daysAgo(10) : null,
    excusedReason: status === 'excused' ? 'Semester exams conflict' : '',
    totalSp,
    highestSpEver,
    level: levelFor(highestSpEver),
    trophyLeague: leagueBand(totalSp),
    legendBadgeUnlocked: legendBadge(highestSpEver),
    leaderboardGroup: leaderboardGroup(start),
    internshipStartDate: start,
    internshipEndDate: new Date('2026-12-30T18:29:59.000Z')
  });
  students.push({ doc: s, bucket, idx: i });
}

// Seed 10 sessions over the last 14 days
const SESSION_DEFS = Array.from({ length: 10 }, (_, i) => {
  const d = daysAgo(14 - i, 15);
  const mon = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = d.getUTCDate();
  return {
    label: `Day ${60 + i} (${day} ${mon}) Evening`,
    date: d,
    startDateTime: new Date(d.getTime() - 60 * 60000),
    endDateTime: d,
    totalMinutes: 60,
    type: 'standup'
  };
});
await Session.insertMany(SESSION_DEFS);

// Build rich SP transactions, attendance, and polls for every active student
const txRows = [];
const attRows = [];
const pollRows = [];
const eventRows = [];

for (const { doc: s, bucket, idx } of students) {
  if (s.status === 'excused') continue;
  const sid = String(s._id);
  const start = new Date(s.internshipStartDate);
  const target = s.totalSp;

  // Initial +100
  let bal = 100;
  txRows.push({
    email: s.email, studentId: sid, category: 'initial', sessionLabel: '',
    deltaMode: 'absolute', deltaValue: 100, appliedDelta: 100, balanceAfter: bal,
    reason: 'Initial Spurti Points credited on internship onboarding.',
    dateTime: new Date(start.getTime() + 3600000)
  });

  // Weekly progression across weeks since start so trajectory lines have smooth curves
  const milestones = [
    { daysAfterJoin: 6,  cat: 'attendance', delta: 40,  reason: 'Week 1 standup attendance tier awards' },
    { daysAfterJoin: 13, cat: 'poll',       delta: 55,  reason: 'Week 2 Spandan poll accuracy awards' },
    { daysAfterJoin: 20, cat: 'spa',        delta: 120, reason: 'SPA peer learning & teaching endorsements' },
    { daysAfterJoin: 27, cat: 'query',      delta: 85,  reason: 'Answered 17 peer queries (approved)' },
    { daysAfterJoin: 34, cat: 'project',    delta: idx < 8 ? 500 : 0, reason: 'Project PR mentor review completed (+500 SP)' }
  ];

  for (const m of milestones) {
    if (!m.delta) continue;
    const dt = new Date(Math.min(now.getTime() - 8 * DAY, start.getTime() + m.daysAfterJoin * DAY));
    if (bal + m.delta > target - 60) continue;
    bal += m.delta;
    txRows.push({
      email: s.email, studentId: sid, category: m.cat, sessionLabel: '',
      deltaMode: 'absolute', deltaValue: m.delta, appliedDelta: m.delta, balanceAfter: bal,
      reason: m.reason, dateTime: dt
    });
  }

  // Recent sessions (last 2 weeks) -> feeds weekly & daily boards + attendance + polls
  const recentPlan = [
    { dAgo: 9, cat: 'attendance', delta: 10, label: SESSION_DEFS[2]?.label || '', reason: 'Present 58 of 60 min (97%) — ≥90% tier' },
    { dAgo: 8, cat: 'poll',       delta: 10, label: SESSION_DEFS[3]?.label || '', reason: 'Spandan poll score 94% of day top — ≥90% tier' },
    { dAgo: 3, cat: 'attendance', delta: Math.max(3, 10 - (idx % 3) * 2), label: SESSION_DEFS[7]?.label || '', reason: 'This week standup attendance award' },
    { dAgo: 2, cat: 'poll',       delta: Math.max(3, 10 - (idx % 4) * 2), label: SESSION_DEFS[8]?.label || '', reason: 'This week Spandan poll accuracy award' },
    { dAgo: 1, cat: 'spa',        delta: idx % 2 === 0 ? 15 : 10, label: '', reason: 'Validated peer teaching endorsement (SPA)' },
    { dAgo: 0, cat: 'quiz',       delta: idx < 5 ? 10 : (idx < 12 ? 5 : 0), label: '', reason: 'Daily FAQ quiz score' }
  ];

  for (const r of recentPlan) {
    if (!r.delta) continue;
    const add = Math.min(r.delta, Math.max(0, target - bal));
    if (add <= 0) continue;
    bal += add;
    txRows.push({
      email: s.email, studentId: sid, category: r.cat, sessionLabel: r.label,
      deltaMode: 'absolute', deltaValue: add, appliedDelta: add, balanceAfter: bal,
      reason: r.reason, dateTime: daysAgo(r.dAgo, 12)
    });
  }

  // Reconcile remaining delta cleanly so sum(appliedDelta) === totalSp
  const rem = target - bal;
  if (rem !== 0) {
    bal += rem;
    txRows.push({
      email: s.email, studentId: sid, category: 'attendance', sessionLabel: SESSION_DEFS[0].label,
      deltaMode: 'absolute', deltaValue: rem, appliedDelta: rem, balanceAfter: bal,
      reason: 'Cumulative standup & poll rubric reconciliation',
      dateTime: daysAgo(12, 16)
    });
  }

  // Attendance & poll records for each of the 10 sessions
  // Give Priya and top students enough cumulative minutes in a base record + 10 recent sessions
  for (let j = 0; j < SESSION_DEFS.length; j++) {
    const sess = SESSION_DEFS[j];
    const missed = idx > 10 && j === SESSION_DEFS.length - 1;
    const mins = missed ? 0 : Math.max(32, 60 - ((idx + j) % 5) * 4);
    const pct = Math.round((mins / 60) * 100);
    attRows.push({
      email: s.email, studentId: sid, sessionLabel: sess.label,
      attendedMinutes: mins, totalSessionMinutes: 60,
      attendancePercentage: pct, qualified: pct >= 75
    });
    const totalQ = 5;
    const attempted = missed ? 0 : Math.max(3, totalQ - ((idx + j) % 2));
    pollRows.push({
      email: s.email, studentId: sid, sessionLabel: sess.label,
      totalQuestions: totalQ, attemptedQuestions: attempted, missedQuestions: totalQ - attempted,
      responses: Array.from({ length: totalQ }, (_, q) => ({
        pollName: sess.label, question: `Q${q + 1}`, response: q < attempted ? 'Option A' : '', attempted: q < attempted
      }))
    });
  }
  // Historical cumulative attendance record so Priya is in the 3,600-minute club (and others near it)
  const histMins = idx === 0 ? 3120 : Math.max(800, 3200 - idx * 140);
  attRows.push({
    email: s.email, studentId: sid, sessionLabel: 'May–Aug Standups Summary',
    attendedMinutes: histMins, totalSessionMinutes: 3600,
    attendancePercentage: Math.round((histMins / 3600) * 100), qualified: histMins >= 2700
  });

  // Recent activity events for Admin Analytics
  if (idx < 14) {
    eventRows.push({
      email: s.email, name: s.name, event: 'page_view', page: 'record',
      timestamp: daysAgo(idx % 5, 10)
    });
  }
}

await SPTransaction.insertMany(txRows);
await AttendanceRecord.insertMany(attRows);
await PollRecord.insertMany(pollRows);
await SessionEvent.insertMany(eventRows);

// Seed SPA, ViBe, PR mirrors, and Journey Plans for Priya & Arjun (and others)
for (const { doc: s, idx } of students.slice(0, 12)) {
  await SpaProgress.updateOne({ email: s.email }, {
    $set: {
      activity: 'Activity 1: Linear Algebra & Matrix Mystics',
      learnValidated: Math.max(10, 48 - idx * 3),
      teachValidated: Math.max(3, 22 - idx * 2),
      learnCredited: Math.max(10, 48 - idx * 3),
      teachCredited: Math.max(3, 22 - idx * 2)
    }
  }, { upsert: true });

  await ActVibeProgress.updateOne({ email: s.email, courseKey: 'onboarding' }, {
    $set: { completionPct: 100, finished: true, exempt: false, mirroredAt: daysAgo(1) }
  }, { upsert: true });
  await ActVibeProgress.updateOne({ email: s.email, courseKey: 'ai' }, {
    $set: { completionPct: idx < 4 ? 100 : 72, finished: idx < 4, exempt: false, mirroredAt: daysAgo(1) }
  }, { upsert: true });
  await ActVibeProgress.updateOne({ email: s.email, courseKey: 'mern' }, {
    $set: { completionPct: idx === 0 ? 85 : Math.max(20, 75 - idx * 5), finished: false, exempt: false, mirroredAt: daysAgo(1) }
  }, { upsert: true });

  await VibeProgress.updateOne({ email: s.email, course: 'mern' }, {
    $set: { pct: idx === 0 ? 85 : 50, weekHours: idx < 3 ? 2.5 : 1.0 }
  }, { upsert: true });

  await ActPullRequest.updateOne({ email: s.email }, {
    $set: { branchOrPrLinks: `https://github.com/vicharanashala/spurti/pull/${101 + idx}`, mirroredAt: daysAgo(2) }
  }, { upsert: true });
  await ActPrReview.updateOne({ email: s.email }, {
    $set: { reviewStatus: idx < 8 ? 'completed' : 'pending_review', reviewedAt: idx < 8 ? daysAgo(1) : null }
  }, { upsert: true });
}

// Priya & Arjun Journey Plans + demo commitment history for Arjun
await JourneyPlan.updateOne({ email: 'priya.demo@example.com' }, {
  $set: {
    standupBy: daysAhead(14),
    vibeBy: daysAhead(21),
    spaBy: daysAhead(18),
    projectBy: daysAhead(10)
  }
}, { upsert: true });
await JourneyPlan.updateOne({ email: 'arjun.demo@example.com' }, {
  $set: {
    standupBy: daysAhead(16),
    vibeBy: daysAhead(25),
    spaBy: daysAhead(20)
  }
}, { upsert: true });

await Commitment.create({
  email: 'arjun.demo@example.com',
  type: 'vibe',
  stake: 100,
  multiplier: 2,
  potentialWin: 200,
  potentialLoss: 100,
  reserved: 0,
  debited: true,
  deadline: daysAgo(5),
  status: 'won',
  resultDelta: 200,
  settledAt: daysAgo(5),
  label: '+40% Fundamentals of AI (stake 100 @ 2×)',
  course: 'ai',
  goalPct: 40,
  baselinePct: 60
});

// Seed permanent achievement cards for Priya & top students
const priya = students[0].doc;
const priyaSid = String(priya._id);
const achRows = [
  ['rank:poll:week:2026-08-03:1', 'rank', 'poll',       1, '🥇', 'Poll Champion',          'Week of Aug 3–9',       '240 SP',               daysAgo(25)],
  ['rank:poll:week:2026-07-27:2', 'rank', 'poll',       2, '🥈', 'Poll Champion',          'Week of Jul 27 – Aug 2','190 SP',               daysAgo(32)],
  ['rank:total:all:all:2',        'rank', 'total',      2, '🥈', 'Cohort Champion',        'All-time',              '1,680 SP',             daysAgo(12)],
  ['rank:attendance:all:all:1',   'rank', 'attendance', 1, '🥇', 'Attendance Ace',         'All-time',              '460 SP',               daysAgo(18)],
  ['ms:legend',                   'milestone', '',      0, '🎖️', 'Legend',                 'All-time',              'Crossed 1,500 SP',     daysAgo(10)],
  ['ms:level:15',                 'milestone', '',      0, '⭐', 'Reached Level 15',       'All-time',              '1,500+ Spurti Points', daysAgo(10)],
  ['ms:club3600',                 'milestone', '',      0, '⏱️', '3,600-Minute Club',      'All-time',              'Standup attendance goal completed', daysAgo(5)]
];
const insertedAchs = await Achievement.insertMany(achRows.map(([achId, kind, board, place, icon, title, period, detail, at]) => ({
  studentId: priyaSid, achId, kind, board, place, icon, title, period,
  periodKey: achId.includes(':week:') ? achId.split(':')[3] : 'all',
  detail, verifyId: newVerifyId(), earnedAt: at
})));

// Seed sample share & view telemetry so Admin -> Achievements analytics has data
await ShareEvent.create({
  studentId: priyaSid, email: priya.email, name: priya.name,
  achId: insertedAchs[0].achId, verifyId: insertedAchs[0].verifyId, title: insertedAchs[0].title,
  kind: 'rank', board: 'poll', place: 1, period: insertedAchs[0].period, periodKey: insertedAchs[0].periodKey,
  earnedAt: insertedAchs[0].earnedAt, captionEdited: true, captionChars: 215, platform: 'linkedin', at: daysAgo(3)
});
await AchievementView.create({
  verifyId: insertedAchs[0].verifyId, achId: insertedAchs[0].achId, studentId: priyaSid,
  board: 'poll', kind: 'rank', found: true, ref: 'linkedin.com', uaFamily: 'windows', bot: false, viewerDay: 'demo-viewer-1', at: daysAgo(2)
});

console.log(`seeded students: ${students.length}`);
console.log(`seeded transactions: ${txRows.length}`);
console.log(`seeded attendance records: ${attRows.length}`);
console.log(`seeded priya achievements: ${insertedAchs.length} (verify code: ${insertedAchs[0].verifyId})`);
await closeDb();
