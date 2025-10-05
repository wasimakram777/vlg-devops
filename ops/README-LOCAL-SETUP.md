# Local Dev & Docker Setup

> 15-minute local bootstrap. No global installs required if you use Docker.

## Option A — Docker (recommended)

```bash
# From repo root
docker compose up --build -d

# Open:
# Frontend: http://localhost:3000
# Backend:  http://localhost:8080
```

> Note: The provided `docker-compose.yml` passes `NUXT_PUBLIC_BACKEND_BASE=http://backend:8080` to the frontend.
> Add the following tiny patch in `packages/frontend/server/utils/backend.ts` so Nuxt prefers this env var in any environment:

```ts
// packages/frontend/server/utils/backend.ts
export function getBackendBaseURL() {
  const config = useRuntimeConfig()
  // NEW: prefer explicit env var if provided
  // @ts-ignore
  if (config.public?.backendBase) return config.public.backendBase

  if ('dev' === config.public.apiEnvironment) {
    return 'http://localhost:8080'
  } else {
    return 'http://186.201.152.216'
  }
}
```
and add this to `nuxt.config.ts`:
```ts
export default defineNuxtConfig({
  runtimeConfig: {
    public: {
      apiEnvironment: process.env.NUXT_PUBLIC_API_ENVIRONMENT || 'dev',
      backendBase: process.env.NUXT_PUBLIC_BACKEND_BASE || ''
    }
  }
})
```

With that, the containerized frontend will talk to the containerized backend via `http://backend:8080`.

## Option B — Native (requires PHP 8.1+, Swoole ext, Node 20, pnpm, composer)

```bash
# Backend
cd packages/backend
composer install
php bin/server.php  # listens on :8080

# Frontend (in a new terminal)
cd packages/frontend
corepack enable
pnpm install
NUXT_PUBLIC_API_ENVIRONMENT=dev pnpm dev  # listens on :3000
```

## Makefile shortcuts
```bash
make docker-up     # build + start containers
make docker-down   # stop & remove containers
make dev           # native dev (requires Swoole extension)
make test          # frontend unit tests
make lint          # lints
```

## Production build (optional)
- Frontend: `pnpm build` then `pnpm preview` (or `pm2` if you prefer).
- Backend: container as provided; configure DB via env vars and replace SQLite with MySQL in `config/database.php`.
