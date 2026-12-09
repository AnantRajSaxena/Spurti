import { createPgModel } from '../database/model.js';
import { query } from '../database/connect.js';

const AnnouncementAck = createPgModel({
  table: 'announcement_acks',
  timestamps: false,
  conflictTargets: [['announcementId', 'email']],
  fields: {
    announcementId: { col: 'announcement_id', type: 'text', required: true },
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    ackedAt: { col: 'acked_at', type: 'date', default: () => new Date() }
  }
});

AnnouncementAck.readCounts = async function readCounts() {
  const res = await query('SELECT announcement_id AS "_id", COUNT(*)::int AS reads FROM announcement_acks GROUP BY announcement_id');
  return res.rows;
};

export default AnnouncementAck;
