# Build from the repo root: docker build -f apps/api/Dockerfile .
FROM node:20-alpine AS build
ENV HUSKY=0
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages ./packages
COPY apps/api ./apps/api
RUN pnpm install --frozen-lockfile --filter "@storyverse/api..."
RUN pnpm --filter "@storyverse/api..." build
RUN pnpm --filter @storyverse/api deploy --prod /out

FROM node:20-alpine
RUN apk add --no-cache openssl
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out .
RUN npx prisma generate
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && if [ \"$RUN_SEED\" = 'true' ]; then node dist/prisma/seed.js; fi && node dist/src/main.js"]
