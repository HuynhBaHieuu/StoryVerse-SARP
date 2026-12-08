# Roadmap

Phase 1 delivers the monorepo, auth, works, progress tracking, spoiler-aware reviews, an AI-service
stub and most of the UI (mock data where the backend is not built). Later phases:

| Feature                                                   | Phase | Where it will live                                                                                                                   |
| --------------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Admin CRUD for works/units/genres                         | 2     | `apps/api/src/works` (admin controller), `apps/web/src/pages/admin`                                                                  |
| Adaptation Map (LN ↔ manga ↔ anime ↔ film, unit mappings) | 2     | new Prisma models `Adaptation`, `UnitMapping`; `apps/api/src/adaptations`; replace MSW handler `GET /works/:id/adaptations`          |
| Milestone Wiki (facts gated by progress)                  | 2     | `apps/api/src/wiki` reusing `reviews/visibility.ts`; replace MSW `GET /works/:id/wiki`                                               |
| Discussions / comments                                    | 2     | `apps/api/src/discussions`; replace MSW `GET /works/:id/discussions`                                                                 |
| Spoiler classifier wired into review creation             | 2     | `apps/api/src/reviews` → HTTP call to `apps/ai-service` `POST /spoiler/predict`                                                      |
| PhoBERT spoiler model (dataset + training)                | 2–3   | `research/` notebooks; weights on Hugging Face Hub; served by `apps/ai-service/app/spoiler.py` behind `SpoilerModel`                 |
| RAG spoiler-free AI assistant (pgvector)                  | 3     | `apps/ai-service` (embeddings, retrieval filtered by `orderIndex`), `vector` columns via Prisma raw SQL; replace MSW `POST /ai/chat` |
| File upload + EPUB/PDF personal reader                    | 3     | MinIO (S3) storage, `apps/api/src/library-files`; `apps/web/src/pages/ReaderPage.tsx`                                                |
| Social feed, follows, communities                         | 3     | `apps/api/src/social`; replace MSW `GET /feed`                                                                                       |
| Realtime notifications & chat                             | 3     | Socket.IO gateway `apps/api/src/realtime` (client already in web deps); BullMQ jobs on Redis                                         |
| Recommendations & statistics                              | 3     | `apps/ai-service` + `apps/api/src/stats`; replace MSW `GET /users/:id/stats`, `GET /admin/stats`                                     |
| Moderation workflow (reports, appeals)                    | 3     | `apps/api/src/moderation`, MODERATOR role already exists                                                                             |
| Premium payments (PayOS / VNPay)                          | 4     | `apps/api/src/billing` with webhooks; replace MSW `GET /plans`                                                                       |
| Google OAuth (real)                                       | 2     | `apps/api/src/auth/strategies/google.strategy.ts` is a stub reading `.env` keys                                                      |

## Mobile (not in this project)

A future `apps/mobile` (React Native / Expo) would reuse `@storyverse/shared` (types, enums, Zod
schemas) and the same NestJS API. It is intentionally not created.
