import type { MAP_SOURCES } from './map'

export type MapSource = keyof typeof MAP_SOURCES

export const FAR_ZOOM = 9

export const NAMES_ZOOM = 10

export interface PackShape {
  root: number
  from: number
  to: number
}

export interface MapLayer {
  source: MapSource
  packs: PackShape[]
}

export const MAP_LAYERS = {
  streets: {
    source: 'ways',
    packs: [
      { root: 10, from: 10, to: 11 },
      { root: 12, from: 12, to: 13 },
    ],
  },
  houses: { source: 'ways', packs: [{ root: 12, from: 14, to: 14 }] },
  hills: {
    source: 'ground',
    packs: [
      { root: 10, from: 10, to: 11 },
      { root: 12, from: 12, to: 12 },
    ],
  },
} satisfies Record<string, MapLayer>

export type MapLayerId = keyof typeof MAP_LAYERS

export const MAP_LAYER_IDS = ['streets', 'houses', 'hills'] as const satisfies readonly MapLayerId[]

export const AREA = {
  km: 27,
  zoom: 12,
  fewest: 3,
  most: 8,
}

export const AREA_LIMITS = {
  bytes: 47_000_000,
  tiles: 2900,
  atOnce: 4,
  tries: 4,
  waitMs: 800,
}

export const AREA_GUESS = {
  streets: 4.7,
  houses: [
    [1, 0],
    [2, 2],
  ],
  hill: 75_000,
} as const

export const DRAWN_LAYERS = [
  'landcover',
  'park',
  'water',
  'waterway',
  'transportation',
  'transportation_name',
  'building',
  'water_name',
  'place',
]
