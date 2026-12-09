import { createPgModel } from '../database/model.js';

export const ActVibeProgress = createPgModel({
  table: 'act_vibe_progress',
  timestamps: false,
  conflictTargets: [['email', 'courseKey']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    courseKey: { col: 'course_key', type: 'text', required: true },
    completionPct: { col: 'completion_pct', type: 'number', default: 0 },
    finished: { col: 'finished', type: 'bool', default: false },
    exempt: { col: 'exempt', type: 'bool', default: false },
    mirroredAt: { col: 'mirrored_at', type: 'date', default: null }
  }
});

export const ActPullRequest = createPgModel({
  table: 'act_pull_requests',
  timestamps: false,
  conflictTargets: [['email']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    branchOrPrLinks: { col: 'branch_or_pr_links', type: 'text', default: '' },
    mirroredAt: { col: 'mirrored_at', type: 'date', default: null }
  }
});

export const ActPrReview = createPgModel({
  table: 'act_pr_reviews',
  timestamps: false,
  conflictTargets: [['email']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    reviewStatus: { col: 'review_status', type: 'text', default: '' },
    reviewedAt: { col: 'reviewed_at', type: 'date', default: null },
    resubmissionCount: { col: 'resubmission_count', type: 'int', default: 0 }
  }
});
