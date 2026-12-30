// The map of a route: where it comes from, how much of the view from far stays on the phone, and its ink.
export const MAP_SOURCES = {
  /** says where the newest tiles are */
  ways: 'https://tiles.openfreemap.org/planet',
  ground: 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
}

// Both ask to be named in the corner of the map itself, for five seconds at least; then the page of the licences does it.
export const MAP_CREDITS = [
  { text: 'OpenMapTiles', href: 'https://openmaptiles.org/' },
  { text: 'OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
]

// The view from far that was seen: about 60 MB. Closer, the map comes from what was downloaded.
export const MAP_STORE = {
  name: 'portion-map-far',
  /** what a version before this kept, closer tiles too */
  before: 'portion-map',
  tiles: 600,
  /** new ones until the oldest are looked for again */
  dropped: 100,
  /** how long the list of the tiles counts as new */
  listMs: 24 * 3_600_000,
}

export const MAP_ZOOM = {
  /** while recording: the next few corners */
  here: 15.8,
  /** of a short walk: near enough that its start and its end stand apart */
  closest: 17.5,
  /** what the servers have; closer than that the last one is made larger */
  ways: 14,
  ground: 12,
}

// The dot is sure of itself once the phone says it is off by no more than this many metres.
export const SURE_M = 20

export const HILLS = {
  /** a hill looks flat from above without it */
  raised: 1.6,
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
  /** the way from its start over its middle to its finish */
  along: [string, string, string]
  /** the ground the phone may have been on */
  unsure: string
  /** where somebody stood */
  stop: string
  /** how much of the way's colour the ground has that somebody may be on */
  doubt: number
}

export interface MapLight {
  /** from above, from below, and back from what the sun hits */
  sky: [number, number, number]
  /** of the sun, how far it wraps around, and how much an edge catches */
  key: [number, number, number]
  /** where a wall stands on the ground, how much darker both are: at the line itself, softly around it, and over a wall */
  foot: [number, number, number]
}

// Dark clay needs a stronger sun, brighter edges and a darker foot than pale clay.
export const MAP_LIGHT: Record<'dark' | 'light', MapLight> = {
  dark: { sky: [0.34, 0.14, 0.05], key: [0.66, 0.35, 0.18], foot: [0.45, 0.5, 0.16] },
  light: { sky: [0.62, 0.34, 0.07], key: [0.54, 0.27, 0.05], foot: [0.2, 0.2, 0.08] },
}

// Each house has a colour of its own, and its neighbours another. In OKLCH: how bright and how colourful all of them are,
// and the hue the circle begins with. Deep and dusty by night, pale as paper by day.
export const MAP_HOUSES: Record<'dark' | 'light', { bright: number; colourful: number; from: number }> = {
  dark: { bright: 0.46, colourful: 0.026, from: 20 },
  light: { bright: 0.9, colourful: 0.02, from: 20 },
}

// The greys of the app, with a breath of green in the parks and of blue in the water, so that the way has all the colour.
// From its start to its finish it also stands out more and more, for eyes that see fewer colours. Yellow is only for a stop.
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

export interface MapFog {
  /** from a hollow between two clouds to a crest in the sun */
  inks: readonly [string, string, string, string]
  /** how dark the land is on which it throws its shadow */
  shadow: number
}

// What is not on the phone lies under it: clouds by moonlight, or by day.
export const MAP_FOG: Record<'dark' | 'light', MapFog> = {
  dark: { inks: ['#18191c', '#2d2c30', '#494746', '#77716a'], shadow: 0.5 },
  light: { inks: ['#bac8d4', '#d8e0e8', '#f0f3f6', '#fffefb'], shadow: 0.2 },
}

// Without the fog, what is not on the phone is dimmed, and a place that was chosen less than the rest.
export const MAP_DIM: Record<'dark' | 'light', { ink: string; rest: number; chosen: number }> = {
  dark: { ink: '#050505', rest: 0.46, chosen: 0.18 },
  light: { ink: '#3b3a38', rest: 0.42, chosen: 0.16 },
}
