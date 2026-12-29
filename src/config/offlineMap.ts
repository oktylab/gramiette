import type { MAP_SOURCES } from './map'

export type MapSource = keyof typeof MAP_SOURCES

// Down to here the map of the whole world is there, so that a place can be found. Closer, only what was downloaded.
export const FAR_ZOOM = 9
// From here on the map knows the small towns and the parts of a large one.
export const NAMES_ZOOM = 10

// One file on the phone: the tiles between two zooms that lie in one square of the zoom `root`.
export interface PackShape {
  root: number
  from: number
  to: number
}

export interface MapLayer {
  source: MapSource
  packs: PackShape[]
}

// A place is downloaded with all of these at the same time. One that is added later is loaded for the places somebody has
// already, without the others.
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

// How large a place is: a square of about so many km, made of squares of one zoom.
export const AREA = {
  km: 27,
  zoom: 12,
  /** squares to a side, near the poles and at the equator */
  fewest: 3,
  most: 8,
}

// OpenFreeMap allows 50 MB, 3,000 tiles and 4 at once for each download a person starts. A very dense city ends a little
// earlier at its edge.
export const AREA_LIMITS = {
  bytes: 47_000_000,
  tiles: 2900,
  atOnce: 4,
  tries: 4,
  /** before the second try, and twice as long before each one after */
  waitMs: 800,
}

// The size before the download, from what a few tiles weigh. Measured on 2026-12-29 in Lisbon, Paris, Algiers, Lagos and a
// village.
export const AREA_GUESS = {
  /** all zooms of the streets together weigh so many times what zoom 12 does */
  streets: 4.7,
  /** which of the 4 by 4 tiles with houses in each square are asked */
  houses: [
    [1, 0],
    [2, 2],
  ],
  /** of the hills in each square */
  hill: 75_000,
} as const

// The rest of a tile is never drawn: shops, house numbers, borders. In Paris that is two thirds of it.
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
