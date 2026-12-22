# StoryVerse – A Spoiler-Aware Review Platform

Vietnamese platform for reviewing movies, series, anime, books, manga and light novels. Each review
is pinned to a point in the story. Reviews past **your** progress stay hidden until you reach that
point or choose to reveal them.

## Requirements

- Node.js 20+ and pnpm 9 (`npm i -g pnpm@9`)
- A PostgreSQL 16 database with pgvector: Supabase (what `.env` uses) or Docker
- Optional: Python 3.11 (AI service), Docker (whole stack)

## Running (recommended for development)

```bash
pnpm install
cp .env.example .env   # first time only: set DATABASE_URL / DIRECT_URL
pnpm db:migrate        # only when the database has no tables yet or there is a new migration
pnpm db:seed           # only if you want demo data (safe to re-run)
pnpm dev               # web http://localhost:5173 · api http://localhost:3000/api
```

Once the database is set up, `pnpm dev` is all you need each day. Use `pnpm dev:web` or
`pnpm dev:api` to run one app. Code changes reload automatically.

**Supabase:** `DATABASE_URL` = transaction pooler (port 6543) + `?pgbouncer=true&connection_limit=1`;
`DIRECT_URL` = session pooler (port 5432), used by migrations.
**Local database instead:** `docker compose up -d postgres redis` and keep the `.env.example` URLs.

## Running everything with Docker

Best for demos on a machine that only has Docker:

```bash
docker compose up --build
```

Web http://localhost:8080 · API http://localhost:3000/api · AI http://localhost:8000/docs.
This uses its own local Postgres (not Supabase), migrated and seeded on start. Code changes
need a rebuild.

## AI service (optional)

```bash
cd apps/ai-service
py -3.11 -m venv .venv; .venv\Scripts\activate   # macOS/Linux: python -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

## Demo accounts

Password for all: `StoryVerse@123`.

| Email               | Role      | Notes                                         |
| ------------------- | --------- | --------------------------------------------- |
| admin@storyverse.vn | ADMIN     | completed _Bến Đò Cuối_                       |
| mod@storyverse.vn   | MODERATOR |                                               |
| linh@storyverse.vn  | USER      | at S1E5 of _Bến Đò Cuối_: sees hidden reviews |
| minh@storyverse.vn  | USER      |                                               |

## Other commands

| Command                                                     | What it does                                |
| ----------------------------------------------------------- | ------------------------------------------- |
| `pnpm build` / `pnpm lint` / `pnpm typecheck` / `pnpm test` | Run across all JS packages                  |
| `pnpm test:e2e`                                             | Playwright end-to-end tests                 |
| `pnpm --filter @storyverse/api db:reset`                    | Drop, migrate and reseed the database       |
| `pnpm --filter @storyverse/api db:seed:moveek`              | Add or refresh the Moveek now-showing films |

## Structure

```
apps/web          React + Vite + Tailwind, shadcn/ui, GSAP, MSW mocks
apps/api          NestJS + Prisma (PostgreSQL + pgvector), JWT, Swagger at /api/docs
apps/ai-service   FastAPI spoiler-detection stub
packages/shared   types and Zod schemas shared by web and api
docs/             CONTRIBUTING, DESIGN, FEATURES, ROADMAP
```

Pages without a backend yet use MSW mocks (`apps/web/src/mocks/handlers.ts`) with the contracts in
`packages/shared/src/future.ts`. API endpoints are listed in Swagger.

See [CONTRIBUTING](docs/CONTRIBUTING.md), [DESIGN](docs/DESIGN.md) and [ROADMAP](docs/ROADMAP.md).
