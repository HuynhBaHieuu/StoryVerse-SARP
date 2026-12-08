# Build from the repo root: docker build -f apps/web/Dockerfile .
FROM node:20-alpine AS build
ENV HUSKY=0
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /repo
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY packages ./packages
COPY apps/web ./apps/web
RUN pnpm install --frozen-lockfile --filter "@storyverse/web..."
ARG VITE_API_URL=http://localhost:3000/api
ARG VITE_ENABLE_MSW=true
ENV VITE_API_URL=$VITE_API_URL VITE_ENABLE_MSW=$VITE_ENABLE_MSW
RUN pnpm --filter @storyverse/web exec vite build

FROM nginx:1.27-alpine
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
EXPOSE 80
