import { createPgModel } from '../database/model.js';

const Student = createPgModel({
  table: 'students',
  timestamps: true,
  conflictTargets: [['email']],
  fields: {
    name: { col: 'name', type: 'text', required: true, trim: true },
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    alternateEmail: { col: 'alternate_email', type: 'text', lowercase: true, trim: true, default: '' },
    internshipStartDate: { col: 'internship_start_date', type: 'date', required: true },
    internshipEndDate: { col: 'internship_end_date', type: 'date', default: null },
    status: { col: 'status', type: 'text', default: 'active' },
    excusedAt: { col: 'excused_at', type: 'date', default: null },
    excusedReason: { col: 'excused_reason', type: 'text', default: '' },
    totalSp: { col: 'total_sp', type: 'number', default: 100 },
    highestSpEver: { col: 'highest_sp_ever', type: 'number', default: 100 },
    level: { col: 'level', type: 'int', default: 1 },
    trophyLeague: { col: 'trophy_league', type: 'text', default: 'Bronze II' },
    legendBadgeUnlocked: { col: 'legend_badge_unlocked', type: 'bool', default: false },
    leaderboardGroup: { col: 'leaderboard_group', type: 'text', default: '' },
    surveyCompleted: { col: 'survey_completed', type: 'bool', default: false },
    surveyCompletedAt: { col: 'survey_completed_at', type: 'date', default: null },
    poll2Completed: { col: 'poll2_completed', type: 'bool', default: false },
    poll2CompletedAt: { col: 'poll2_completed_at', type: 'date', default: null },
    poll3Completed: { col: 'poll3_completed', type: 'bool', default: false },
    poll3CompletedAt: { col: 'poll3_completed_at', type: 'date', default: null },
    achievementsSeenAt: { col: 'achievements_seen_at', type: 'date', default: null },
    consentVersion: { col: 'consent_version', type: 'text', default: '' },
    consentDecidedAt: { col: 'consent_decided_at', type: 'date', default: null },
    e2Arm: { col: 'e2_arm', type: 'text', default: '' }
  }
});

export default Student;
