import type { FineGroup } from '@/config/mapFine'

export const GROUP_ICONS: Record<FineGroup, string> = {
  houses: 'buildings',
  light: 'sun',
  ground: 'mountains',
  roads: 'road',
  names: 'letters',
  view: 'lens',
  way: 'path',
  dots: 'pin',
  unsure: 'circle',
  glass: 'eye',
}

// Which way the keys of a keyboard move an amount.
export const KEYS: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }
