import { createPgModel } from '../database/model.js';

const SessionEvent = createPgModel({
  table: 'session_events',
  timestamps: true,
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    name: { col: 'name', type: 'text', required: true, trim: true },
    event: { col: 'event', type: 'text', required: true },
    page: { col: 'page', type: 'text', required: true },
    recordViewed: { col: 'record_viewed', type: 'text', default: '' },
    timestamp: { col: 'timestamp', type: 'date', default: () => new Date() }
  }
});

export default SessionEvent;
