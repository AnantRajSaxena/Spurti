import { createPgModel } from '../database/model.js';
import { query } from '../database/connect.js';

const SPTransaction = createPgModel({
  table: 'sp_transactions',
  timestamps: true,
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    studentId: { col: 'student_id', type: 'text', default: null },
    category: { col: 'category', type: 'text', required: true },
    sessionLabel: { col: 'session_label', type: 'text', default: '' },
    deltaMode: { col: 'delta_mode', type: 'text', default: 'absolute' },
    deltaValue: { col: 'delta_value', type: 'number', required: true },
    appliedDelta: { col: 'applied_delta', type: 'number', required: true },
    balanceAfter: { col: 'balance_after', type: 'number', required: true },
    reason: { col: 'reason', type: 'text', required: true },
    dateTime: { col: 'date_time', type: 'date', required: true }
  }
});

SPTransaction.sumByStudentCatSql = async function sumByStudentCatSql(match = {}) {
  const where = ['student_id IS NOT NULL'];
  const params = [];
  if (match.dateTime?.$gte) {
    params.push(new Date(match.dateTime.$gte));
    where.push(`date_time >= $${params.length}`);
  }
  if (match.dateTime?.$lt) {
    params.push(new Date(match.dateTime.$lt));
    where.push(`date_time < $${params.length}`);
  }
  if (match.category) {
    params.push(String(match.category));
    where.push(`category = $${params.length}`);
  }
  const sql = `SELECT student_id AS sid, category AS cat, SUM(applied_delta) AS sp FROM sp_transactions WHERE ${where.join(' AND ')} GROUP BY student_id, category`;
  const res = await query(sql, params);
  return res.rows.map((r) => ({ sid: r.sid, cat: r.cat, sp: Number(r.sp) || 0 }));
};

export default SPTransaction;
