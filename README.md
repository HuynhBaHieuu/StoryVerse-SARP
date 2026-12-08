# StoryVerse – A Spoiler-Aware Review Platform

Vietnamese platform for reviewing movies, series, anime, books, manga and light novels. Every
review is pinned to a point in the story; reviews beyond **your** progress stay hidden behind a veil
until you reach them (or choose to reveal them).

This is **Phase 1**: a runnable monorepo with auth, works, progress tracking and spoiler-aware
reviews end-to-end, plus most of the UI (screens without a backend use MSW mocks with the final API
shapes).

## Requirements

- Node.js 20+ and pnpm 9 (`npm i -g pnpm@9`)
- Python 3.11 (AI service)
- PostgreSQL 16 with pgvector – via Docker (`docker compose`) **or** a hosted Postgres such as Supabase
- Docker (optional, to run the whole stack)

## Quick start (whole stack with Docker)

```bash
cp .env.example .env          # defaults work with docker compose
docker compose up --build
```

Web http://localhost:8080 · API http://localhost:3000/api · Swagger http://localhost:3000/api/docs ·
AI http://localhost:8000/docs. The API container runs migrations and the seed on start.

## Running each app alone

```bash
pnpm install
cp .env.example .env           # set DATABASE_URL / DIRECT_URL (see below)
pnpm db:migrate                # prisma migrate deploy (enables pgvector)
pnpm db:seed                   # demo users, 13 works, reviews
pnpm dev                       # web + api (Turborepo)
pnpm dev:web                   # web only  → http://localhost:5173
pnpm dev:api                   # api only  → http://localhost:3000/api
```

AI service (outside pnpm):

```bash
cd apps/ai-service
python -m venv .venv && . .venv/bin/activate   # Windows: py -3.11 -m venv .venv; .venv\Scripts\activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

### Database options

- **Docker**: `docker compose up postgres redis` and keep the `.env.example` URLs.
- **Supabase** (pgvector is available): `DATABASE_URL` = transaction pooler (port 6543) +
  `?pgbouncer=true&connection_limit=1`; `DIRECT_URL` = session pooler (port 5432), used by migrations.

### Other scripts

| Command                                                     | What it does                                                                             |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `pnpm build` / `pnpm lint` / `pnpm typecheck` / `pnpm test` | Turborepo across all JS packages                                                         |
| `pnpm test:e2e`                                             | Playwright: register → login → browse → open work → +1 progress → hidden review → reveal |
| `pnpm screenshots`                                          | Every page, light/dark, 375px/1280px → `apps/web/screenshots/`                           |
| `pnpm --filter @storyverse/api db:reset`                    | Drop, migrate and reseed                                                                 |

## Repository structure

```
storyverse/
├── apps/
│   ├── web/          React 18 + Vite + TS, Tailwind v4, shadcn/ui, GSAP, TanStack Query, MSW, Playwright (e2e/)
│   ├── api/          NestJS + Prisma (PostgreSQL + pgvector), JWT, RBAC, Swagger
│   └── ai-service/   FastAPI spoiler-detection stub (Python 3.11, own pyproject)
├── packages/
│   ├── shared/       @storyverse/shared – enums, DTO types, Zod schemas, mock-feature contracts
│   ├── eslint-config/  shared flat config, forbids cross-app imports
│   └── tsconfig/     base / react / nest presets
├── research/         dataset + PhoBERT notes (large files live outside Git)
├── docs/             DESIGN.md, ROADMAP.md, CONTRIBUTING.md
├── .github/          CI workflow, CODEOWNERS, PR template
└── docker-compose.yml
```

Apps share a repo, not a runtime: web and api never import each other (ESLint enforces it) and
both consume API types from `@storyverse/shared`, so a contract change breaks both builds.

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    W[apps/web<br/>React + Vite]
    M[MSW mocks<br/>feed, wiki, AI chat…]
  end
  S[(packages/shared<br/>types + Zod)]
  A[apps/api<br/>NestJS]
  AI[apps/ai-service<br/>FastAPI]
  DB[(PostgreSQL 16<br/>+ pgvector)]
  R[(Redis 7<br/>reserved: BullMQ)]

  W -- REST /api --> A
  W -. not-yet-built endpoints .-> M
  W --- S
  A --- S
  A -- Prisma --> DB
  A -. Phase 2: spoiler check .-> AI
  A -. Phase 3: queues .-> R
```

## Seeded accounts

Password for all: `StoryVerse@123` (`SEED_PASSWORD`).

| Email               | Role      | Notes                                                     |
| ------------------- | --------- | --------------------------------------------------------- |
| admin@storyverse.vn | ADMIN     | completed _Bến Đò Cuối_                                   |
| mod@storyverse.vn   | MODERATOR |                                                           |
| linh@storyverse.vn  | USER      | at S1E5 of _Bến Đò Cuối_ – good for seeing hidden reviews |
| minh@storyverse.vn  | USER      |                                                           |

All 13 works are fictional (so spoilers are ours to invent). _Thành Phố Không Ngủ_ exists as light
novel, manga, anime and film for the adaptation map.

## Main endpoints (prefix `/api`, Swagger at `/api/docs`)

All responses: `{ success: true, data }` or `{ success: false, error: { statusCode, code, message, details } }`.

| Method    | Path                                                             | Auth                                                                     |
| --------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| POST      | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout` | –                                                                        |
| GET       | `/me`                                                            | user                                                                     |
| GET       | `/auth/google`, `/auth/google/callback`                          | stub (501 until keys are set)                                            |
| GET       | `/works?q&type&genre&year&sort&page&pageSize`                    | – (search ignores diacritics)                                            |
| GET       | `/works/:idOrSlug`                                               | optional (adds `myProgress`)                                             |
| GET       | `/genres`                                                        | –                                                                        |
| GET       | `/progress/me?status=`                                           | user (my library)                                                        |
| GET / PUT | `/progress/:workId`                                              | user (set any milestone / status)                                        |
| POST      | `/progress/:workId/increment`                                    | user (+1)                                                                |
| GET       | `/works/:workId/reviews`                                         | optional – hidden reviews come back with `isHidden: true, content: null` |
| POST      | `/works/:workId/reviews`                                         | user – milestone defaults to the writer's progress                       |
| POST      | `/reviews/:id/reveal`                                            | optional                                                                 |
| GET       | `/users`                                                         | ADMIN                                                                    |
| GET       | `/health`                                                        | –                                                                        |

AI service: `GET /health`, `POST /spoiler/predict`.

### Spoiler rule

`apps/api/src/reviews/visibility.ts` (unit-tested): authors see their own reviews; `COMPLETED`
viewers see everything; guests and viewers without progress count as progress 0 (only
milestone-0 "no spoiler" reviews are open); otherwise a review is hidden when
`milestoneOrderIndex > currentOrderIndex`.

## Pages: REAL vs MOCK

| Page                           | Route                                                              | Data                                              |
| ------------------------------ | ------------------------------------------------------------------ | ------------------------------------------------- |
| Home                           | `/`                                                                | REAL trending list + MOCK new units / adaptations |
| Browse / search                | `/kham-pha`                                                        | REAL                                              |
| Work detail + progress tracker | `/tac-pham/:slug`                                                  | REAL                                              |
| Reviews + composer             | tab _Review_                                                       | REAL                                              |
| Discussions                    | `?tab=thao-luan`                                                   | MOCK                                              |
| Adaptation map                 | `?tab=chuyen-the`                                                  | MOCK                                              |
| Milestone wiki                 | `?tab=wiki`                                                        | MOCK (gated by your REAL progress)                |
| AI assistant                   | `?tab=tro-ly`                                                      | MOCK                                              |
| Login / register               | `/dang-nhap`, `/dang-ky`                                           | REAL (Google button is a stub)                    |
| Profile                        | `/ho-so`                                                           | REAL basic info + MOCK stats/diary                |
| My library                     | `/thu-vien`                                                        | REAL                                              |
| Personal reader                | `/doc/:bookId`                                                     | MOCK                                              |
| Social feed + notifications    | `/bang-tin`, header bell                                           | MOCK                                              |
| Premium / pricing              | `/premium`                                                         | MOCK                                              |
| Admin                          | `/admin`, `/admin/nguoi-dung`, `/admin/bao-cao`, `/admin/tac-pham` | MOCK charts/reports + REAL users/works            |
| 404 / error / maintenance      | `*`, `/loi`, `/bao-tri`                                            | –                                                 |

Turning a mock into the real thing = implement the endpoint with the contract in
`packages/shared/src/future.ts` and delete its MSW handler (`apps/web/src/mocks/handlers.ts`), or set
`VITE_ENABLE_MSW=false` once all are built.

## Helper libraries (beyond the mandated stack) and why

| Library                                                                | Why                                                                  |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `sonner`                                                               | shadcn/ui's toast component                                          |
| `class-variance-authority`, `clsx`, `tailwind-merge`, `tw-animate-css` | required by shadcn/ui components                                     |
| `@fontsource/*`                                                        | self-hosted fonts with Vietnamese subsets (no Google CDN at runtime) |
| `dotenv-cli`                                                           | lets Prisma CLI read the single root `.env`                          |
| `tsx`                                                                  | runs the TypeScript seed                                             |
| `bcrypt`                                                               | password hashing (as specified)                                      |
| `dorny/paths-filter` (CI)                                              | path-based job selection                                             |

## Docs

- [Contributing, branches, PR flow, branch protection](docs/CONTRIBUTING.md)
- [Design direction & tokens](docs/DESIGN.md)
- [Roadmap & where future features will live](docs/ROADMAP.md)
