import { createPgModel } from '../database/model.js';

const JourneyPlan = createPgModel({
  table: 'journey_plans',
  timestamps: true,
  conflictTargets: [['email']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    standupBy: { col: 'standup_by', type: 'date', default: null },
    vibeBy: { col: 'vibe_by', type: 'date', default: null },
    spaBy: { col: 'spa_by', type: 'date', default: null },
    projectBy: { col: 'project_by', type: 'date', default: null },
    atSet: { col: 'at_set', type: 'jsonb', default: {} }
  }
});

export default JourneyPlan;
