// The map of a route: where it comes from, how much of it stays on the phone, and its ink.
export const MAP_SOURCES = {
  /** says where the newest tiles are */
  ways: 'https://tiles.openfreemap.org/planet',
  ground: 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
}

// Both ask to be named in the corner of the map itself.
export const MAP_CREDITS = [
  { text: '© OpenMapTiles', href: 'https://openmaptiles.org/' },
  { text: '© OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
]

// About 200 MB at 40 kB each: a large city with the country around it.
export const MAP_STORE = { name: 'portion-map', tiles: 5000, dropped: 500 }

export const MAP_ZOOM = {
  /** while recording: the next few corners */
  here: 15.8,
  /** of a short walk, so that it does not fill the screen with two houses */
  closest: 16.5,
  /** what the servers have; closer than that the last one is made larger */
  ways: 14,
  ground: 12,
}

// The dot is sure of itself once the phone says it is off by no more than this many metres.
export const SURE_M = 20

export const HILLS = {
  /** a hill looks flat from above without it */
  raised: 1.6,
  /** degrees the map leans over */
  tilt: 50,
}

// One sun for the ground, the houses and their shadows. It stays where it is when the map is turned.
export const SUN = {
  /** degrees from north it shines from */
  from: 320,
  /** degrees down from straight above */
  down: 56,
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
  /** 0 to 1: how much the light of the sun and the sky counts */
  shadow: number
  way: string
  wayQuiet: string
}

// The greys of the app, so that only the way is ink.
export const MAP_INK: Record<'dark' | 'light', MapInk> = {
  dark: {
    ground: '#2e2e31',
    green: '#2a2c2c',
    water: '#17171a',
    house: '#5e5e64',
    smallRoad: '#49494d',
    bigRoad: '#6e6e74',
    roadEdge: '#2e2e31',
    words: '#c4c4cb',
    halo: '#1f1f22',
    shade: '#0f0f11',
    light: '#5a5a60',
    shadow: 0.85,
    way: '#ffffff',
    wayQuiet: '#8f8f98',
  },
  light: {
    ground: '#ececef',
    green: '#e2e8e2',
    water: '#cdd5dc',
    house: '#f4f4f6',
    smallRoad: '#ffffff',
    bigRoad: '#ffffff',
    roadEdge: '#d9d9de',
    words: '#5c5c64',
    halo: '#f4f4f5',
    shade: '#a2a2ab',
    light: '#ffffff',
    shadow: 0.6,
    way: '#0f0f10',
    wayQuiet: '#96969e',
  },
}
