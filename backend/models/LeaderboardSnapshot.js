import { createPgModel } from '../database/model.js';

const LeaderboardSnapshot = createPgModel({
  table: 'leaderboard_snapshots',
  timestamps: true,
  conflictTargets: [['boardKey']],
  fields: {
    boardKey: { col: 'board_key', type: 'text', required: true },
    window: { col: 'window', type: 'text', required: true },
    category: { col: 'category', type: 'text', required: true },
    scope: { col: 'scope', type: 'text', required: true },
    group: { col: 'group', type: 'text', default: null },
    weekStart: { col: 'week_start', type: 'date', default: null },
    weekLabel: { col: 'week_label', type: 'text', default: '' },
    builtAt: { col: 'built_at', type: 'date', default: () => new Date() },
    rows: { col: 'rows', type: 'jsonb', default: [] }
  }
});

export default LeaderboardSnapshot;
