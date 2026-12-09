// Recompute the cached weekly/all-time/category/cohort leaderboard boards and
// store them in leaderboard_snapshots. Wire into sp-refresh (after sync-levels).
//   node server/scripts/buildLeaderboards.js
import 'dotenv/config';
import { connectDb, closeDb } from '../database/connect.js';
import { computeAndStoreLeaderboards } from '../services/leaderboards.js';

async function main() {
  await connectDb();
  const r = await computeAndStoreLeaderboards();
  console.log('leaderboards rebuilt:', r);
  await closeDb();
}

main().catch((e) => { console.error(e); process.exit(1); });
