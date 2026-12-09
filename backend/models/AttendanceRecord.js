import { createPgModel } from '../database/model.js';
import { query } from '../database/connect.js';

const AttendanceRecord = createPgModel({
  table: 'attendance_records',
  timestamps: true,
  conflictTargets: [['email', 'sessionLabel']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    studentId: { col: 'student_id', type: 'text', default: null },
    sessionLabel: { col: 'session_label', type: 'text', required: true },
    attendedMinutes: { col: 'attended_minutes', type: 'number', default: 0 },
    totalSessionMinutes: { col: 'total_session_minutes', type: 'number', required: true },
    attendancePercentage: { col: 'attendance_percentage', type: 'number', default: 0 },
    qualified: { col: 'qualified', type: 'bool', default: false },
    transactionId: { col: 'transaction_id', type: 'text', default: null }
  }
});

AttendanceRecord.totalMinutesFor = async function totalMinutesFor(email) {
  const res = await query('SELECT COALESCE(SUM(attended_minutes), 0) AS m FROM attendance_records WHERE email = $1', [String(email || '').trim().toLowerCase()]);
  return Number(res.rows[0]?.m) || 0;
};

export default AttendanceRecord;
