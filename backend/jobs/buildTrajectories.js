// Recompute the cohort + onboarding-group average SP trajectories and store the
// 'latest' trajectory snapshot.
//   node server/scripts/buildTrajectories.js
import 'dotenv/config';
import { connectDb, closeDb } from '../database/connect.js';
import { computeAndStoreTrajectories } from '../services/trajectory.js';

async function main() {
  await connectDb();
  const r = await computeAndStoreTrajectories();
  console.log('trajectory snapshot rebuilt:', r);
  await closeDb();
}

main().catch(e => { console.error(e); process.exit(1); });
