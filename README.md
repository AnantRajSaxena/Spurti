# Spurti

Student self-motivation and engagement tracking platform for the **VLED Summership internship at IIT Ropar**. Spurti awards **Spurti Points (SP)** for consistent participation — standups, polls, peer teaching/learning (SPA), peer query answering, project PR reviews, and daily quizzes — and turns them into levels, trophy leagues, leaderboards, journey goals, and shareable achievement cards.

## Project Structure

```text
├── frontend/               React + Vite UI (deployable to Vercel)
│   ├── src/                UI components, progress math, canvas share cards, styles
│   ├── vercel.json         Vercel SPA & asset rewrite rules
│   └── vite.config.js      Dev server & API proxy
├── backend/                Node.js + Express API (deployable to Render)
│   ├── app.js              Express server & HTTP routes
│   ├── config.js           Environment & session constants
│   ├── database/           Supabase PostgreSQL pool, schema.sql & query model
│   ├── helpers/            Async route wrapper & error handler
│   ├── jobs/               syncLevels.cjs, buildLeaderboards.js, buildTrajectories.js
│   ├── models/             23 PostgreSQL-backed table models
│   ├── seeds/              Demo data & announcement seed scripts
│   └── services/           Leaderboards, levels, achievements, journey, trajectory, streak
├── tests/                  Automated unit tests (node:test)
├── package.json            Root scripts & backend dependencies
└── render.yaml             Render deployment blueprint
```

## Quick Start (Local)

1. Copy `.env.example` to `.env` and set `DATABASE_URL` (Supabase Postgres connection string).
2. Install & build:
   ```bash
   npm run setup
   ```
3. Seed demo data & build snapshots:
   ```bash
   npm run seed
   npm run seed-announcements
   npm run sync-levels
   npm run build-leaderboards
   npm run build-trajectories
   ```
4. Start the app:
   ```bash
   npm start
   ```
   Open `http://localhost:5290/spurti/` (or `http://localhost:5290/spurti/?admin=1` for admin).

## Scripts

- `npm test` — Run all automated test suites (`node --test tests/*.test.js`)
- `npm run lint` — Syntax-check `backend/app.js`
- `npm run build` — Build frontend bundle into `frontend/dist`
- `npm start` — Start Express server on `PORT` (default `5290`)

## Deployment

- **Backend on Render:** Connect repo using `render.yaml` (`npm run setup` → `npm start`) and set `DATABASE_URL` + env vars.
- **Frontend on Vercel:** Set **Root Directory** to `frontend`, **Framework Preset** to `Vite`, and set `VITE_API_URL` to your Render backend URL.
