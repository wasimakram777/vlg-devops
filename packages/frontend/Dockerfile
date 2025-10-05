# Frontend - Nuxt 4 (Dev image for Minikube/Docker)
FROM node:20-alpine

RUN apk add --no-cache libc6-compat

WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.12.3 --activate

# Install deps first for better layer caching
COPY packages/frontend/package.json /app/package.json
COPY packages/frontend/pnpm-lock.yaml /app/pnpm-lock.yaml
RUN pnpm install --frozen-lockfile

# Copy source
COPY packages/frontend/ /app/
RUN pnpm build

ENV NUXT_PUBLIC_API_ENVIRONMENT=dev
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
