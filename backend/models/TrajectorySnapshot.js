import { createPgModel } from '../database/model.js';

const TrajectorySnapshot = createPgModel({
  table: 'trajectory_snapshots',
  timestamps: false,
  conflictTargets: [['key']],
  fields: {
    key: { col: 'key', type: 'text', default: 'latest' },
    weeks: { col: 'weeks', type: 'int', default: 10 },
    cohort: { col: 'cohort', type: 'jsonb', default: [] },
    groups: { col: 'groups', type: 'jsonb', default: {} },
    groupLabels: { col: 'group_labels', type: 'jsonb', default: {} },
    computedAt: { col: 'computed_at', type: 'date', default: null }
  }
});

export default TrajectorySnapshot;
