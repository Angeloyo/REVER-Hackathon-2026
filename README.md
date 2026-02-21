# REVER Hackathon 2026

Platform for running REVER's live hiring hackathon: real-time leaderboard, scoring API, and admin controls.

Built in a few hours for REVER's February 2026 hiring hackathon in Barcelona. Teams competed across 3 phases (UI, Backend, Data), submitting answers via API while a projected leaderboard showed progress in real time.

## How it works

- **Leaderboard** (`/`) — projected at the event, auto-refreshes every 3s. Shows team cards that flash green/red on correct/wrong submissions.
- **Admin panel** (`/admin`) — password-protected. Manage phases, teams, timer, and resets.
- **Submit API** (`POST /api/submit`) — participants submit answers as JSON. Validated against solutions stored in the database.

### The 3 phases

1. **UI** — each team gets a unique numeric answer to find
2. **Backend** — fetch a shipping label image from the API, extract data, submit as structured JSON
3. **Data** — 3 independent sub-challenges, each lights up a progress bar on the leaderboard

Teams that don't submit a correct answer before a phase ends get eliminated.

## Stack

Next.js 16 | React 19 | TypeScript | Supabase (PostgreSQL) | Tailwind CSS 4 | shadcn/ui | Vercel

## Setup

```bash
cd src
npm install
cp .env.example .env.local  # fill in values
npm run dev
```

### Environment variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side only) |
| `ADMIN_SECRET` | Bearer token for admin API endpoints |

### Database

Create the tables using `supabase/schema.sql`, then populate the `solutions` table with expected answers for each challenge.

## Docs

- [API documentation](docs/API.md) — all endpoints, request/response formats
- [Test flow](docs/test-flow.md) — step-by-step walkthrough of a full hackathon run
- [Participant docs](src/public/participant-docs.md) — simplified API reference given to participants
