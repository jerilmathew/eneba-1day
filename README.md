# Eneba-style marketplace

A small marketplace for digital game keys, built for the Eneba internship
assignment: React + TypeScript frontend, a plain PHP (Slim) REST API, and
PostgreSQL.

Every part of the assignment is in: store with filters, sorting and search;
a homepage built from backend blocks; typo-tolerant search from the header;
product pages comparing seller offers; cart, simulated payment and key
delivery; accounts with protected checkout and order history; Eneba-style
dark purple design.

| | |
|---|---|
| Site | https://keymarket-gg.vercel.app |
| API | https://eneba-api-bspr.onrender.com/api/health |

## Running locally

Needs Docker and Node 22.

```bash
make install   # PHP deps (in Docker) and npm deps
make up        # PostgreSQL + API on http://localhost:8080
make db-reset  # create the tables and load the seed data
make web       # frontend on http://localhost:5173
```

The API needs a `JWT_SECRET` in a `.env` file at the repo root (not
committed): copy `.env.example` and fill it with `openssl rand -hex 32`.

## Test cards

Payment is simulated; no money moves. At checkout pick one of:

| Card | Result |
|---|---|
| 4242 4242 4242 4242 | Success: the order is paid and the keys are shown |
| 4000 0000 0000 0002 | Declined: the order is marked failed |
| 4000 0000 0000 9995 | Insufficient funds: the order is marked failed |

## Layout

- `web/` — React app (Vite, Tailwind). Deployed to Vercel.
- `api/` — Slim 4 API, one entry point in `public/index.php`, routes in
  `src/routes/` (products, home, auth, orders). Deployed to Render as a
  Docker service.
- `api/sql/` — schema and seed data.
- `scripts/covers.mjs` — draws the SVG covers and banners; see
  `docs/COVER_CREDITS.md` for where every picture comes from.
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

## Checkout and keys

1. `POST /api/orders` checks, in a transaction, that each offer has enough
   unsold keys, then creates a `pending` order with today's prices copied onto
   the lines.
2. `POST /api/orders/{id}/pay` locks the order row (so it can't be paid twice
   at once) and checks the card.
3. On success it takes keys with `SELECT ... FOR UPDATE SKIP LOCKED`, assigns
   them to the order lines and marks the order `paid`, all in one transaction.
   If another buyer took the last keys in the meantime, it rolls back and
   returns 409; nobody is charged.

Tested by letting two buyers order the last key and pay at the same moment:
one got the key, the other got the 409.

## Authentication

Register hashes the password with `password_hash()` (bcrypt); login checks it
with `password_verify()` and returns a JWT signed with `JWT_SECRET`, valid 7
days. A Slim middleware checks the `Authorization: Bearer` header on the
orders routes. The frontend sends you to `/login?next=...` from checkout and
order pages and brings you back after signing in.

Trade-off: the token is kept in `localStorage`, which any script on the page
could read. An httpOnly cookie would avoid that, at the cost of CSRF
protection and cross-site cookie settings between Vercel and Render.

## What was cut, and why

| Cut | Reason |
|---|---|
| Real payment provider | The assignment allows simulation; the test cards show success and failure |
| Seller accounts and dashboard | Offers are seeded; the buyer flow is what is graded |
| Admin screen for the homepage | Blocks are database rows, so the homepage still comes from the backend |
| Email verification, password reset | Not needed to show protected routes |
| Reviews, currencies, languages | Not in the assignment |
| Server-side wishlist and recently viewed | Both live in `localStorage`, like the cart: enough for one device |
| Server-side cart | A cart in `localStorage` is enough for one device |
| Reserving keys during checkout | Keys are taken at payment with `SKIP LOCKED`; a late buyer gets a clear 409 instead |

## Notes

- Render's free plan sleeps after 15 idle minutes, so the first request can
  take ~30 seconds; the frontend shows a waiting message.
