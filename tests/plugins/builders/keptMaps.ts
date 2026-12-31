import { onTestFinished } from 'vitest'
import { STORAGE_KEYS } from '@/frontend/config/storageKeys'
import type { MapKeptArea } from '@/frontend/schemas/map/mapOffline'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { areaAround } from '@/frontend/utils/map/mapArea'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapsKept(...kept: { name: string; megabytes: number }[]): void {
  const maps = kept.map(({ name, megabytes }, i): MapKeptArea => {
    const packs = { [`half ${i}`]: megabytes * 500_000, [`other ${i}`]: megabytes * 500_000 }
    return { ...areaAround({ lat: 38.7139, lon: -9.1395 + i }), name, packs, isWhole: true, isStopped: false }
  })
  localStorage.setItem(STORAGE_KEYS.offlineMaps, JSON.stringify({ maps }))
  Object.assign(mapOffline, { state: null })
  onTestFinished(() => void Object.assign(mapOffline, { state: null }))
}
