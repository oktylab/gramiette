import { HILLS } from './map'

// What can be tuned on the map, each in one line: the sheet, what is kept and its limits all come from here. The first
// value is the map as it is drawn for everybody. The words are in act.map.fine.<key>.
// By what somebody looks at: the way, the houses, the land they stand on, and how all of it is seen.
export const FINE_SUBJECTS = {
  way: ['line', 'colours', 'dots', 'stops', 'unsure', 'gap'],
  houses: ['shape', 'tones', 'reach'],
  land: ['hills', 'nature', 'roads', 'names'],
  view: ['camera', 'sun', 'shade', 'sharp'],
} as const
export type FineSubject = keyof typeof FINE_SUBJECTS
export type FineGroup = (typeof FINE_SUBJECTS)[FineSubject][number]

export interface FineAmount {
  /** the fog has its own place, beside its switch */
  group: FineGroup | 'fog'
  /** shown only while this is on: houses that stand up, the third dimension, the names */
  needs?: 'solid' | '3d' | 'names'
  first: number
  min: number
  max: number
  step: number
  unit: 'percent' | 'degrees' | 'hue' | 'compass' | 'times' | 'px' | 'plain'
  /** the most of it is no limit at all */
  isEndless?: boolean
}

const percent = { unit: 'percent', min: 0, max: 200, step: 5, first: 100 } as const
// how much of it is seen, from nothing
const share = { ...percent, max: 100 } as const
const hue = { unit: 'hue', min: 0, max: 355, step: 5 } as const

export const MAP_FINE = {
  fogMuch: { group: 'fog', ...percent, min: 20, max: 100, first: 70 },

  wayWidth: { group: 'line', unit: 'px', min: 2, max: 14, step: 0.5, first: 5 },
  wayEdge: { group: 'line', ...percent, max: 100, first: 35 },

  // the first of each hue stands for the ink the way has for everybody, which is not the same by day and by night
  startHue: { group: 'colours', ...hue, first: 260 },
  middleHue: { group: 'colours', ...hue, first: 295 },
  endHue: { group: 'colours', ...hue, first: 355 },
  wayColour: { group: 'colours', ...percent, max: 150 },
  wayBright: { group: 'colours', ...percent, min: 60, max: 140 },

  markerSize: { group: 'dots', ...percent, min: 60, max: 250 },
  beam: { group: 'dots', ...percent, max: 200 },
  startSize: { group: 'dots', ...percent, max: 250 },
  endSize: { group: 'dots', ...percent, max: 250 },

  stopSize: { group: 'stops', ...percent, min: 40, max: 250 },
  stopGrow: { group: 'stops', ...percent, max: 300 },
  stopHue: { group: 'stops', ...hue, first: 85 },
  stopWords: { group: 'stops', ...percent, min: 100, max: 180 },

  areaHue: { group: 'unsure', ...hue, first: 295 },
  areaColour: { group: 'unsure', ...percent, max: 300 },
  areaMelt: { group: 'unsure', ...percent },
  looseSize: { group: 'unsure', ...percent, max: 250 },
  looseApart: { group: 'unsure', ...percent, min: 60, max: 400 },

  guessWidth: { group: 'gap', ...percent, min: 30, max: 150, first: 80 },
  guessDash: { group: 'gap', ...percent, max: 600 },
  guessGap: { group: 'gap', ...percent, min: 50, max: 300 },

  houseHeight: { group: 'shape', needs: 'solid', ...percent, min: 20, max: 500 },
  houseDetail: { group: 'shape', needs: 'solid', ...percent, max: 400 },

  houseHue: { group: 'tones', needs: 'solid', ...hue, first: 0 },
  houseRange: { group: 'tones', needs: 'solid', ...percent, max: 100 },
  houseColour: { group: 'tones', needs: 'solid', ...percent, max: 500 },
  houseBright: { group: 'tones', needs: 'solid', ...percent, min: 40, max: 180 },

  houseFrom: { group: 'reach', needs: 'solid', unit: 'plain', min: 13, max: 17, step: 0.1, first: 13.6 },
  houseFar: {
    group: 'reach',
    needs: 'solid',
    unit: 'percent',
    min: 80,
    max: 400,
    step: 5,
    first: 400,
    isEndless: true,
  },

  relief: { group: 'hills', needs: '3d', unit: 'times', min: 0, max: 5, step: 0.1, first: HILLS.raised },
  hillShade: { group: 'hills', ...percent, max: 100, first: 60 },

  green: { group: 'nature', ...share },
  water: { group: 'nature', ...share },

  roadWidth: { group: 'roads', ...percent, min: 30, max: 300 },
  roadContrast: { group: 'roads', ...percent, max: 300 },
  bigRoads: { group: 'roads', ...share },
  smallRoads: { group: 'roads', ...share },
  paths: { group: 'roads', ...share },
  rails: { group: 'roads', ...share },

  nameSize: { group: 'names', needs: 'names', ...percent, min: 85, max: 250 },
  nameDensity: { group: 'names', needs: 'names', ...percent, min: 25, max: 400 },
  nameEdge: { group: 'names', needs: 'names', unit: 'px', min: 0, max: 4, step: 0.2, first: 1.4 },
  streetNames: { group: 'names', needs: 'names', ...share },
  quarterNames: { group: 'names', needs: 'names', ...share },
  townNames: { group: 'names', needs: 'names', ...share },

  tilt: { group: 'camera', needs: '3d', unit: 'degrees', min: 0, max: 70, step: 1, first: 50 },
  lens: { group: 'camera', needs: '3d', unit: 'degrees', min: 10, max: 60, step: 1, first: 37 },
  haze: { group: 'camera', needs: '3d', ...percent, max: 100, first: 0 },

  // one sun for the hills and the houses, which stays where it is when the map is turned
  sunFrom: { group: 'sun', unit: 'compass', min: 0, max: 355, step: 5, first: 320 },
  sunHeight: { group: 'sun', needs: 'solid', unit: 'degrees', min: 6, max: 84, step: 2, first: 34 },
  sunPower: { group: 'sun', needs: 'solid', ...percent, max: 300 },

  edgeLight: { group: 'shade', needs: 'solid', ...percent, max: 500 },
  wallShade: { group: 'shade', needs: 'solid', ...percent },
  shadeWidth: { group: 'shade', needs: 'solid', ...percent, min: 40, max: 250 },

  sharpness: { group: 'sharp', unit: 'times', min: 0.5, max: 3, step: 0.1, first: 2 },
  groundSharpness: { group: 'sharp', needs: '3d', unit: 'times', min: 1, max: 5, step: 1, first: 3 },
} satisfies Record<string, FineAmount>

export type FineKey = keyof typeof MAP_FINE
export type MapFine = Record<FineKey, number>

const isFineKey = (key: string): key is FineKey => key in MAP_FINE
export const FINE_KEYS = Object.keys(MAP_FINE).filter(isFineKey)
