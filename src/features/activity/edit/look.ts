import type { Stretch } from '@/map/mapView'

export const NOTHING: Look = { borders: [], chosen: null, made: [] }

export interface Look {
  borders: number[]
  chosen: Stretch | null
  made: number[]
}
