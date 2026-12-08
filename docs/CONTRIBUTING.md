# Contributing

## Setup

1. Install Node 20+ (`.nvmrc`), pnpm 9 (`npm i -g pnpm@9`), Python 3.11, Docker (optional).
2. `pnpm install` – also installs Git hooks (Husky).
3. `cp .env.example .env` and fill in values (see README for Supabase / local Postgres).
4. `pnpm db:migrate && pnpm db:seed`
5. `pnpm dev` (web + api) or `pnpm dev:web` / `pnpm dev:api`. AI service: see `apps/ai-service/README.md`.

## Branches

- `main` – stable, deployable. Only merged from `develop` (release) or `hotfix/*`.
- `develop` – integration branch. All feature work targets it.
- `feature/<short-name>`, `fix/<short-name>` – branch from `develop`.

## Commits

[Conventional Commits](https://www.conventionalcommits.org), enforced by commitlint on `commit-msg`:
`feat(web): add progress tracker`, `fix(api): rotate refresh token`, `docs: update roadmap`.
Scopes: `web, api, ai, shared, ci, deps, docs, repo, db`. `pre-commit` runs Prettier on staged files.

## Pull requests

1. Push your branch, open a PR into `develop`, fill in the template (screenshots for UI changes).
2. CI must pass (lint, unit tests, E2E, Docker builds for the apps you touched).
3. At least one approval from a CODEOWNER of the changed paths.
4. Squash-merge. Delete the branch.

## Rules

- Apps never import each other. Shared code goes to `packages/shared` (`@storyverse/shared`).
- UI strings live in `apps/web/src/i18n/vi.ts`. Code, comments, commits and docs are English.
- No datasets, model weights or notebook outputs in Git (see `research/README.md`).
- Never commit `.env` or secrets.

## For the leader: branch protection

GitHub → Settings → Branches → Add rule, once for `main` and once for `develop`:

- Require a pull request before merging, **1 approval**, dismiss stale approvals, require review
  from Code Owners.
- Require status checks to pass: `changes`, `js`, `e2e`, `python`, `docker` (the ones that ran).
- Require branches to be up to date before merging.
- Do not allow force pushes; do not allow deletions.
- (Optional) Include administrators.
