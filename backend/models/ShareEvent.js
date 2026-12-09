import { createPgModel } from '../database/model.js';

const ShareEvent = createPgModel({
  table: 'share_events',
  timestamps: false,
  fields: {
    studentId: { col: 'student_id', type: 'text', required: true },
    email: { col: 'email', type: 'text', default: '' },
    name: { col: 'name', type: 'text', default: '' },
    achId: { col: 'ach_id', type: 'text', required: true },
    verifyId: { col: 'verify_id', type: 'text', default: '' },
    title: { col: 'title', type: 'text', default: '' },
    kind: { col: 'kind', type: 'text', default: '' },
    board: { col: 'board', type: 'text', default: '' },
    place: { col: 'place', type: 'int', default: 0 },
    period: { col: 'period', type: 'text', default: '' },
    periodKey: { col: 'period_key', type: 'text', default: '' },
    earnedAt: { col: 'earned_at', type: 'date', default: null },
    captionEdited: { col: 'caption_edited', type: 'bool', default: false },
    captionChars: { col: 'caption_chars', type: 'int', default: 0 },
    platform: { col: 'platform', type: 'text', required: true },
    at: { col: 'at', type: 'date', default: () => new Date() }
  }
});

export default ShareEvent;
