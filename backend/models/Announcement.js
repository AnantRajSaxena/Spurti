import { createPgModel } from '../database/model.js';

const Announcement = createPgModel({
  table: 'announcements',
  timestamps: true,
  fields: {
    title: { col: 'title', type: 'text', required: true },
    body: { col: 'body', type: 'text', required: true },
    postedAt: { col: 'posted_at', type: 'date', default: () => new Date() },
    audience: { col: 'audience', type: 'jsonb', default: [] },
    active: { col: 'active', type: 'bool', default: true }
  }
});

export default Announcement;
