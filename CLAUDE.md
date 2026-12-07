# Working notes for AI sessions in this repository

Eneba internship assignment, built in one day (about 12 hours): an
Eneba-style marketplace for digital game keys. The build plan is the source
of truth for scope; build nothing beyond it.

## Stack

| Part | Choice | Hosted on |
|---|---|---|
| Frontend | React + TypeScript, Vite, React Router, Tailwind CSS (`web/`) | Vercel |
| Backend | PHP 8.3, Slim 4, PDO, firebase/php-jwt (`api/`) | Render (Docker) |
| Database | PostgreSQL 16 with `pg_trgm` (`api/sql/`) | Neon |

## Rules

- **The chat is published.** The full AI conversation is part of the
  submission. Never ask for, repeat or write secrets (database URLs,
  passwords, the JWT secret) in chat. They go only in `.env` files (not
  committed) and in the Render / Vercel dashboards.
- **Nothing is pushed or deployed, and no account is created, without the
  author's explicit OK.**
- **One feature at a time.** After each: say what was created, explain each
  new file in a sentence or two, show it working (curl or the browser), then
  wait for review.
- **Plain code the author can explain.** Slim routes calling PDO with
  prepared statements, React function components. No repositories, ORMs,
  service layers or state libraries.
- **Claude writes most of the code; the plan sets the scope.** If something
  isn't in the plan, ask before adding it.
- Errors from the API are always `{ "error": "message" }` with a fitting
  status code.

## Build order (one day)

1. Hour 1 — Skeleton and first deploy (`GET /api/health`, hello page)
2. Hours 2–3 — Data and store page
3. Hour 4 — Product page and search
4. Hour 5 — Homepage blocks
5. Hour 6 — Sign-in
6. Hours 7–8 — Cart, checkout and keys
7. Hours 9–10 — Eneba styling
8. Hours 11–12 — Finish and submit

## Environment

- PHP and Composer are not installed on the host; all PHP runs in Docker.
- Node 22 runs on the host for `web/`.
- Local PostgreSQL runs in Docker on host port 5436.

## Commands

- `make install` — install PHP (in Docker) and npm dependencies
- `make up` — start PostgreSQL and the API (http://localhost:8080)
- `make web` — start the frontend (http://localhost:5173, proxies `/api`)
- `make down` — stop the containers
- `make psql` — open a psql shell on the local database
- `make ai-log` — export this project's Claude Code sessions to `docs/ai-log/`
  (run at the end of every session; check it for secrets before committing)
