import { createPgModel } from '../database/model.js';

const Commitment = createPgModel({
  table: 'commitments',
  timestamps: true,
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    type: { col: 'type', type: 'text', required: true },
    stake: { col: 'stake', type: 'number', required: true },
    multiplier: { col: 'multiplier', type: 'number', required: true },
    potentialWin: { col: 'potential_win', type: 'number', required: true },
    potentialLoss: { col: 'potential_loss', type: 'number', required: true },
    reserved: { col: 'reserved', type: 'number', default: 0 },
    debited: { col: 'debited', type: 'bool', default: false },
    deadline: { col: 'deadline', type: 'date', required: true },
    status: { col: 'status', type: 'text', default: 'active' },
    resultDelta: { col: 'result_delta', type: 'number', default: 0 },
    settledAt: { col: 'settled_at', type: 'date', default: null },
    label: { col: 'label', type: 'text', default: '' },
    course: { col: 'course', type: 'text', default: '' },
    goalPct: { col: 'goal_pct', type: 'number', default: 0 },
    baselinePct: { col: 'baseline_pct', type: 'number', default: 0 },
    tier: { col: 'tier', type: 'text', default: '' },
    tierFloor: { col: 'tier_floor', type: 'number', default: 0 },
    sessionsTarget: { col: 'sessions_target', type: 'int', default: 0 },
    weekStart: { col: 'week_start', type: 'date', default: null },
    weekEnd: { col: 'week_end', type: 'date', default: null }
  }
});

export default Commitment;
