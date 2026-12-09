import { createPgModel } from '../database/model.js';

const StandupWaiver = createPgModel({
  table: 'standup_waivers',
  timestamps: false,
  conflictTargets: [['email']],
  fields: {
    email: { col: 'email', type: 'text', lowercase: true, trim: true },
    minutesAtWaiver: { col: 'minutes_at_waiver', type: 'number', default: 0 },
    waivedFrom: { col: 'waived_from', type: 'date', default: null },
    reason: { col: 'reason', type: 'text', default: '' }
  }
});

export default StandupWaiver;
