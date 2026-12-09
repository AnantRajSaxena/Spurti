import crypto from 'crypto';
import { createPgModel } from '../database/model.js';

const AchievementView = createPgModel({
  table: 'achievement_views',
  timestamps: false,
  fields: {
    verifyId: { col: 'verify_id', type: 'text', required: true },
    achId: { col: 'ach_id', type: 'text', default: '' },
    studentId: { col: 'student_id', type: 'text', default: '' },
    board: { col: 'board', type: 'text', default: '' },
    kind: { col: 'kind', type: 'text', default: '' },
    found: { col: 'found', type: 'bool', default: true },
    ref: { col: 'ref', type: 'text', default: '' },
    uaFamily: { col: 'ua_family', type: 'text', default: 'other' },
    bot: { col: 'bot', type: 'bool', default: false },
    viewerDay: { col: 'viewer_day', type: 'text', default: '' },
    at: { col: 'at', type: 'date', default: () => new Date() }
  }
});

let salt = crypto.randomBytes(32);
let saltDay = '';
function dailySalt() {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== saltDay) { salt = crypto.randomBytes(32); saltDay = today; }
  return salt;
}

export function viewerDayHash(ip, ua) {
  if (!ip) return '';
  return crypto.createHmac('sha256', dailySalt()).update(`${ip}|${ua || ''}`).digest('hex').slice(0, 16);
}

const BOTS = /bot|crawler|spider|facebookexternalhit|linkedinbot|slackbot|whatsapp|telegram|twitterbot|discordbot|preview|embedly|quora link preview|redditbot|applebot|bingpreview|curl|wget|python-requests|headlesschrome/i;
export function isBot(ua) { return BOTS.test(String(ua || '')); }

export function uaFamilyOf(ua) {
  const s = String(ua || '');
  if (/iPhone|iPad|iPod/i.test(s)) return 'ios';
  if (/Android/i.test(s)) return 'android';
  if (/Windows/i.test(s)) return 'windows';
  if (/Macintosh|Mac OS X/i.test(s)) return 'mac';
  if (/Linux/i.test(s)) return 'linux';
  return 'other';
}

export default AchievementView;
