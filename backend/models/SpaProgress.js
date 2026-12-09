import { createPgModel } from '../database/model.js';

const SpaProgress = createPgModel({
  table: 'spa_progresses',
  timestamps: true,
  conflictTargets: [['email']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    activity: { col: 'activity', type: 'text', default: 'Activity 1: Linear Algebra' },
    learnValidated: { col: 'learn_validated', type: 'int', default: 0 },
    teachValidated: { col: 'teach_validated', type: 'int', default: 0 },
    learnCredited: { col: 'learn_credited', type: 'int', default: 0 },
    teachCredited: { col: 'teach_credited', type: 'int', default: 0 },
    auditFail: { col: 'audit_fail', type: 'bool', default: false },
    fraud: { col: 'fraud', type: 'bool', default: false },
    auditPenaltyApplied: { col: 'audit_penalty_applied', type: 'bool', default: false },
    fraudPenaltyApplied: { col: 'fraud_penalty_applied', type: 'bool', default: false },
    penaltyApplied: { col: 'penalty_applied', type: 'number', default: 0 },
    penaltyAt: { col: 'penalty_at', type: 'date', default: null }
  }
});

export default SpaProgress;
