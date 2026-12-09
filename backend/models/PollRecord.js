import { createPgModel } from '../database/model.js';

const PollRecord = createPgModel({
  table: 'poll_records',
  timestamps: true,
  conflictTargets: [['email', 'sessionLabel']],
  fields: {
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    studentId: { col: 'student_id', type: 'text', default: null },
    sessionLabel: { col: 'session_label', type: 'text', required: true },
    totalQuestions: { col: 'total_questions', type: 'int', default: 0 },
    attemptedQuestions: { col: 'attempted_questions', type: 'int', default: 0 },
    missedQuestions: { col: 'missed_questions', type: 'int', default: 0 },
    responses: { col: 'responses', type: 'jsonb', default: [] },
    transactionId: { col: 'transaction_id', type: 'text', default: null }
  }
});

export default PollRecord;
