import { createPgModel } from '../database/model.js';

const ResearchConsent = createPgModel({
  table: 'research_consents',
  timestamps: true,
  fields: {
    studentId: { col: 'student_id', type: 'text', required: true },
    email: { col: 'email', type: 'text', required: true, lowercase: true, trim: true },
    version: { col: 'version', type: 'text', required: true },
    records: { col: 'records', type: 'bool', required: true },
    surveys: { col: 'surveys', type: 'bool', required: true },
    quotations: { col: 'quotations', type: 'bool', required: true },
    optedOut: { col: 'opted_out', type: 'bool', required: true },
    decidedAt: { col: 'decided_at', type: 'date', required: true }
  }
});

export default ResearchConsent;
