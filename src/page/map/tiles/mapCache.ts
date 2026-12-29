import { MAP_STORE } from '@/config/map'

// Null where a browser keeps nothing, as in a private window.
export async function openMapCache(): Promise<Cache | null> {
  if (!('caches' in globalThis)) return null
  return caches.open(MAP_STORE.name).catch(() => null)
}
