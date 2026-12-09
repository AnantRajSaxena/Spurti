import { createPgModel } from '../database/model.js';

const Session = createPgModel({
  table: 'sessions',
  timestamps: true,
  conflictTargets: [['label']],
  fields: {
    label: { col: 'label', type: 'text', required: true },
    date: { col: 'date', type: 'date', required: true },
    startDateTime: { col: 'start_date_time', type: 'date', default: null },
    endDateTime: { col: 'end_date_time', type: 'date', required: true },
    totalMinutes: { col: 'total_minutes', type: 'number', required: true },
    type: { col: 'type', type: 'text', default: '' },
    attendanceFile: { col: 'attendance_file', type: 'text', default: '' },
    pollFile: { col: 'poll_file', type: 'text', default: '' }
  }
});

export default Session;
