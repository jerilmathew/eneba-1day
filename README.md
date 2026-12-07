# Eneba-style marketplace

A small marketplace for digital game keys, built for the Eneba internship
assignment: React + TypeScript frontend, a plain PHP (Slim) REST API, and
PostgreSQL.

> Work in progress — one-day build, hours 2–3 done: data and store page.

| | |
|---|---|
| Site | https://eneba-1day.vercel.app |
| API | https://eneba-api-bspr.onrender.com/api/health |

## Running locally

Needs Docker and Node 22.

```bash
make install   # PHP deps (in Docker) and npm deps
make up        # PostgreSQL + API on http://localhost:8080
make db-reset  # create the tables and load the seed data
make web       # frontend on http://localhost:5173
```

## Layout

- `web/` — React app (Vite, Tailwind). Deployed to Vercel.
- `api/` — Slim 4 API, one entry point in `public/index.php`, routes in
  `src/app.php`. Deployed to Render as a Docker service.
- `api/sql/` — schema and seed data (from hour 2).
- `docs/ai-log/` — the AI conversation history (`make ai-log`).

## Notes

- Render's free plan sleeps after 15 idle minutes, so the first request can
  take ~30 seconds; the frontend shows a waiting message.
