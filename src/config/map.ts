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

export const HILLS = {
  /** a hill looks flat from above without it */
  raised: 1.6,
  /** degrees the map leans over */
  tilt: 55,
  /** metres of climb for each kilometre from which a route is shown leaning */
  from: 25,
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
}

// The greys of the app, so that only the way is ink.
export const MAP_INK: Record<'dark' | 'light', MapInk> = {
  dark: {
    ground: '#131314',
    green: '#18191a',
    water: '#050506',
    house: '#26262a',
    smallRoad: '#303034',
    bigRoad: '#46464c',
    roadEdge: '#131314',
    words: '#a1a1a8',
    halo: '#131314',
    shade: '#000000',
    light: '#3c3c42',
    way: '#f4f4f5',
    wayQuiet: '#77777f',
  },
  light: {
    ground: '#efeff1',
    green: '#e6e8e6',
    water: '#d3d6da',
    house: '#dcdce0',
    smallRoad: '#ffffff',
    bigRoad: '#ffffff',
    roadEdge: '#cfcfd5',
    words: '#5c5c64',
    halo: '#f4f4f5',
    shade: '#8a8a92',
    light: '#ffffff',
    way: '#0f0f10',
    wayQuiet: '#96969e',
  },
}
