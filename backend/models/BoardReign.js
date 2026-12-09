import { createPgModel } from '../database/model.js';

const BoardReign = createPgModel({
  table: 'board_reigns',
  timestamps: true,
  fields: {
    board: { col: 'board', type: 'text', required: true },
    studentId: { col: 'student_id', type: 'text', required: true },
    name: { col: 'name', type: 'text', default: '' },
    from: { col: 'from', type: 'date', required: true },
    to: { col: 'to', type: 'date', default: null },
    sp: { col: 'sp', type: 'number', default: 0 },
    peakSp: { col: 'peak_sp', type: 'number', default: 0 },
    awarded: { col: 'awarded', type: 'bool', default: false },
    achId: { col: 'ach_id', type: 'text', default: '' }
  }
});

export default BoardReign;
