import { createPgModel } from '../database/model.js';

const E2CardEvent = createPgModel({
  table: 'e2_card_events',
  timestamps: true,
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    arm: { col: 'arm', type: 'text', required: true },
    event: { col: 'event', type: 'text', required: true },
    phase: { col: 'phase', type: 'text', default: '' },
    value: { col: 'value', type: 'text', default: '' }
  }
});

export default E2CardEvent;
