# Eneba-style marketplace

A small marketplace for digital game keys, built for the Eneba internship
assignment: React + TypeScript frontend, a plain PHP (Slim) REST API, and
PostgreSQL.

> Work in progress — one-day build, hour 4 done: product page and search.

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

## Search

One query handles partial names and typos (`api/src/routes/products.php`):
`title ILIKE '%q%'` for partial names, and pg_trgm's
`word_similarity(q, title) > 0.3` for misspellings. Results are ordered by
titles starting with the search first, then by similarity.

At scale: `ILIKE` can use the GIN trigram index on `products.title`, but
`word_similarity()` called as a function checks every row. With many products
you would use the `q <% title` operator, which uses the index, with
`pg_trgm.word_similarity_threshold` set to 0.3 (`SET LOCAL` in the search
transaction, since Neon's connection pooler makes database-level settings
unreliable). With 25 products the full check takes well under a millisecond.

| Search | Finds |
|---|---|
| mincraft | Minecraft ✓ |
| eldn ring | Elden Ring, Shadow of the Erdtree ✓ |
| cyberpnk | Cyberpunk 2077, Phantom Liberty ✓ |
| spidrman | Marvel's Spider-Man 2 ✓ |
| hogwarts legcy | Hogwarts Legacy ✓ |
| red ded | Red Dead Redemption 2 ✓ |
| forza horizn | Forza Horizon 5 ✓ |
| starfeld | Starfield ✓ (also Stardew Valley) |
| witcher, zelda | The partial name finds the full title ✓ |
| gta | Nothing ✗: an abbreviation, not a typo |
| fifa | Nothing ✗: the old name of EA Sports FC |

Abbreviations and old names would need a list of aliases per product; that
is not in this build.

## Notes

- Render's free plan sleeps after 15 idle minutes, so the first request can
  take ~30 seconds; the frontend shows a waiting message.
