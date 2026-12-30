export const MAP_SOURCES = {
  ways: 'https://tiles.openfreemap.org/planet',
  ground: 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
}

export const MAP_CREDITS = [
  { text: 'OpenMapTiles', href: 'https://openmaptiles.org/' },
  { text: 'OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
]

export const MAP_STORE = {
  name: 'portion-map-far',
  before: 'portion-map',
  tiles: 600,
  dropped: 100,
  listMs: 24 * 3_600_000,
}

export const MAP_ZOOM = {
  here: 15.8,
  closest: 17.5,
  ways: 14,
  ground: 12,
}

export const SURE_M = 20

export const HILLS = {
  raised: 1.6,
}

export const MAP_LIGHT: Record<'dark' | 'light', MapLight> = {
  dark: { sky: [0.34, 0.14, 0.05], key: [0.66, 0.35, 0.18], foot: [0.45, 0.5, 0.16] },
  light: { sky: [0.62, 0.34, 0.07], key: [0.54, 0.27, 0.05], foot: [0.2, 0.2, 0.08] },
}

export const MAP_HOUSES: Record<'dark' | 'light', { bright: number; colourful: number; from: number }> = {
  dark: { bright: 0.46, colourful: 0.026, from: 20 },
  light: { bright: 0.9, colourful: 0.02, from: 20 },
}

export const MAP_INK: Record<'dark' | 'light', MapInk> = {
  dark: {
    ground: '#2b2a28',
    green: '#283029',
    water: '#151c1f',
    house: '#5c5b58',
    smallRoad: '#484746',
    bigRoad: '#62605e',
    roadEdge: '#2b2a28',
    words: '#bfbdbb',
    halo: '#171614',
    shade: '#0c0b0a',
    light: '#5c5b58',
    way: '#ffffff',
    wayQuiet: '#878683',
    along: ['#4f8bff', '#a985ff', '#ff8fc0'],
    unsure: '#a985ff',
    stop: '#ffd166',
    doubt: 0.24,
  },
  light: {
    ground: '#eeedea',
    green: '#daecdd',
    water: '#c3dae7',
    house: '#f6f5f4',
    smallRoad: '#ffffff',
    bigRoad: '#ffffff',
    roadEdge: '#dad9d6',
    words: '#5c5b58',
    halo: '#fbfaf9',
    shade: '#a6a4a1',
    light: '#ffffff',
    way: '#1c1b19',
    wayQuiet: '#94928f',
    along: ['#3f7bea', '#7a4fd6', '#c01f78'],
    unsure: '#7a4fd6',
    stop: '#ffbe1a',
    doubt: 0.17,
  },
}

export const MAP_DIM: Record<'dark' | 'light', { ink: string; rest: number; chosen: number }> = {
  dark: { ink: '#050505', rest: 0.46, chosen: 0.18 },
  light: { ink: '#3b3a38', rest: 0.42, chosen: 0.16 },
}

export interface MapInk {
  ground: string
  green: string
  water: string
  house: string
  smallRoad: string
  bigRoad: string
  roadEdge: string
  words: string
  halo: string
  shade: string
  light: string
  way: string
  wayQuiet: string
  along: [string, string, string]
  unsure: string
  stop: string
  doubt: number
}

export interface MapLight {
  sky: [number, number, number]
  key: [number, number, number]
  foot: [number, number, number]
}

export type MapTheme = keyof typeof MAP_INK
