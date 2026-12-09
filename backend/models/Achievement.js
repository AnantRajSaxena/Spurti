import crypto from 'crypto';
import { createPgModel } from '../database/model.js';
import { query } from '../database/connect.js';

const Achievement = createPgModel({
  table: 'achievements',
  timestamps: true,
  conflictTargets: [['studentId', 'achId']],
  fields: {
    studentId: { col: 'student_id', type: 'text', required: true },
    achId: { col: 'ach_id', type: 'text', required: true },
    kind: { col: 'kind', type: 'text', default: 'rank' },
    board: { col: 'board', type: 'text', default: '' },
    place: { col: 'place', type: 'int', default: 0 },
    icon: { col: 'icon', type: 'text', default: '🏆' },
    title: { col: 'title', type: 'text', required: true },
    period: { col: 'period', type: 'text', default: '' },
    periodKey: { col: 'period_key', type: 'text', default: '' },
    detail: { col: 'detail', type: 'text', default: '' },
    verifyId: { col: 'verify_id', type: 'text', default: null },
    earnedAt: { col: 'earned_at', type: 'date', default: () => new Date() }
  }
});

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
const LIMIT = 256 - (256 % ALPHABET.length);

export function newVerifyId() {
  let s = '';
  while (s.length < 8) {
    for (const b of crypto.randomBytes(8 - s.length)) {
      if (b < LIMIT) s += ALPHABET[b % ALPHABET.length];
    }
  }
  return `SPRT-${s.slice(0, 4)}-${s.slice(4, 8)}`;
}

export async function awardAchievements(specs, attempts = 5) {
  let pending = specs.map((s) => ({ ...s, doc: { ...s.doc, verifyId: newVerifyId() } }));
  for (let i = 0; i < attempts && pending.length; i++) {
    const clashed = [];
    for (const s of pending) {
      const d = s.doc;
      try {
        await query(
          `INSERT INTO achievements
            (student_id, ach_id, kind, board, place, icon, title, period, period_key, detail, verify_id, earned_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           ON CONFLICT (student_id, ach_id) DO NOTHING`,
          [
            String(d.studentId),
            String(d.achId),
            d.kind || 'rank',
            d.board || '',
            Number(d.place) || 0,
            d.icon || '🏆',
            d.title,
            d.period || '',
            d.periodKey || '',
            d.detail || '',
            d.verifyId,
            d.earnedAt ? new Date(d.earnedAt) : new Date()
          ]
        );
      } catch (err) {
        if (err?.code === '23505' && /verify_id/.test(`${err.constraint || ''} ${err.detail || ''}`)) {
          clashed.push(s);
        } else {
          throw err;
        }
      }
    }
    pending = clashed.map((s) => ({ ...s, doc: { ...s.doc, verifyId: newVerifyId() } }));
  }
  if (pending.length) {
    throw new Error(`could not mint a unique verifyId after ${attempts} attempts`);
  }
}

export default Achievement;
