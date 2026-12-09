import { createPgModel } from '../database/model.js';

const VibeProgress = createPgModel({
  table: 'vibe_progresses',
  timestamps: true,
  conflictTargets: [['email', 'course']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    course: { col: 'course', type: 'text', required: true },
    pct: { col: 'pct', type: 'number', default: 0 },
    weekHours: { col: 'week_hours', type: 'number', default: 0 },
    priorCompleted: { col: 'prior_completed', type: 'bool', default: false }
  }
});

export default VibeProgress;
