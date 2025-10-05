import { useRuntimeConfig, useFetch } from '#app'
import { createError } from 'h3'

// Backend DTOs as returned by the PHP Router
// See backend routes in `packages/backend/src/Router.php`
export interface ArtistDto {
  ArtistId: number
  Name: string | null
}

export interface AlbumDto {
  AlbumId: number
  Title: string | null
  ArtistId: number | null
  Artist: ArtistDto | null
}

export interface GenreDto {
  GenreId: number
  Name: string | null
}

function getApiBaseUrl(environment: string) {
  if (environment === 'dev') {
    return 'http://localhost:8080'
  }
  return 'http://186.201.152.216'
}

export const useApi = () => {
  const config = useRuntimeConfig()
  const baseURL = getApiBaseUrl(config.public.apiEnvironment || 'dev')

  async function get<T = unknown>(path: string) {
    const isInternal = path.startsWith('/api')

    // Keep path as-is; set baseURL only for external calls.
    const opts: { key: string; baseURL?: string } = { key: path }
    if (!isInternal) {
      opts.baseURL = baseURL
    }

    const { data, error } = await useFetch<T>(path, opts)
    if (error.value) {
      throw createError({ statusCode: 500, statusMessage: error.value.message })
    }
    return data.value as T
  }

  // Helper for backend responses shaped as: { data: T }
  async function getData<T = unknown>(path: string) {
    const res = await get<unknown>(path)
    if (res && typeof res === 'object' && 'data' in res) {
      return (res as { data: T }).data
    }
    return res as T
  }

  return { baseURL, get, getData }
}
