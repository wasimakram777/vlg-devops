// packages/frontend/app/server/utils/backend.ts
import type { FetchOptions } from 'ofetch'

export function getBackendBaseURL() {
  const config = useRuntimeConfig()

  type PublicCfg = {
    backendBase?: string
    apiEnvironment?: string
  }
  const pub = config.public as unknown as PublicCfg

  // Prefer explicit backend base if provided
  const explicit = pub?.backendBase
  if (explicit && String(explicit).trim().length > 0) {
    return String(explicit)
  }

  const env = pub?.apiEnvironment || 'dev'

  if (env === 'dev') {
    return 'http://localhost:8080'
  }
  return 'http://backend.vgl.svc.cluster.local:8080'
}

function joinUrl(base: string, path: string) {
  const b = base.replace(/\/+$/, '')
  const p = path.replace(/^\/+/, '')
  return `${b}/${p}`
}

export async function proxyBackend<T>(path: string, init?: FetchOptions): Promise<T> {
  const base = getBackendBaseURL()
  const url = joinUrl(base, path)
  return await $fetch<T>(url, init) // typed, no `any`
}
