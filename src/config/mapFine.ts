import { HILLS } from './map'

// What can be tuned on the map, each in one line: the sheet, what is kept and its limits all come from here. The first
// value is the map as it is drawn for everybody. The words are in act.map.fine.<key>.
export const FINE_GROUPS = [
  'way',
  'dots',
  'unsure',
  'glass',
  'view',
  'houses',
  'light',
  'ground',
  'roads',
  'names',
] as const
export type FineGroup = (typeof FINE_GROUPS)[number]

export interface FineAmount {
  group: FineGroup
  /** shown only while this is on: houses that stand up, the third dimension, the names */
  needs?: 'solid' | '3d' | 'names'
  first: number
  min: number
  max: number
  step: number
  unit: 'percent' | 'degrees' | 'times' | 'px' | 'plain'
  /** the most of it is no limit at all */
  isEndless?: boolean
}

const percent = { unit: 'percent', min: 0, max: 200, step: 5, first: 100 } as const
// how much of it is seen, from nothing
const share = { ...percent, max: 100 } as const
const hue = { unit: 'degrees', min: 0, max: 355, step: 5 } as const

export const MAP_FINE = {
  houseHeight: { group: 'houses', needs: 'solid', ...percent, min: 20, max: 500 },
  houseColour: { group: 'houses', needs: 'solid', ...percent, max: 500 },
  houseRange: { group: 'houses', needs: 'solid', ...percent, max: 100 },
  houseHue: { group: 'houses', needs: 'solid', unit: 'degrees', min: 0, max: 355, step: 5, first: 0 },
  houseBright: { group: 'houses', needs: 'solid', ...percent, min: 40, max: 180 },
  houseDetail: { group: 'houses', needs: 'solid', ...percent, max: 400 },
  houseFrom: { group: 'houses', needs: 'solid', unit: 'plain', min: 13, max: 17, step: 0.1, first: 13.6 },
  houseFar: {
    group: 'houses',
    needs: 'solid',
    unit: 'percent',
    min: 80,
    max: 400,
    step: 5,
    first: 400,
    isEndless: true,
  },

  // one sun for the hills and the houses, which stays where it is when the map is turned
  sunFrom: { group: 'light', unit: 'degrees', min: 0, max: 355, step: 5, first: 320 },
  sunHeight: { group: 'light', needs: 'solid', unit: 'degrees', min: 6, max: 84, step: 2, first: 34 },
  sunPower: { group: 'light', needs: 'solid', ...percent, max: 300 },
  edgeLight: { group: 'light', needs: 'solid', ...percent, max: 500 },
  wallShade: { group: 'light', needs: 'solid', ...percent },
  shadeWidth: { group: 'light', needs: 'solid', ...percent, min: 40, max: 250 },

  relief: { group: 'ground', needs: '3d', unit: 'times', min: 0, max: 5, step: 0.1, first: HILLS.raised },
  hillShade: { group: 'ground', ...percent, max: 100, first: 60 },
  green: { group: 'ground', ...share },
  water: { group: 'ground', ...share },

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

  tilt: { group: 'view', needs: '3d', unit: 'degrees', min: 0, max: 70, step: 1, first: 50 },
  lens: { group: 'view', needs: '3d', unit: 'degrees', min: 10, max: 60, step: 1, first: 37 },
  haze: { group: 'view', needs: '3d', ...percent, max: 100, first: 0 },
  sharpness: { group: 'view', unit: 'times', min: 0.5, max: 3, step: 0.1, first: 2 },
  groundSharpness: { group: 'view', needs: '3d', unit: 'times', min: 1, max: 5, step: 1, first: 3 },

  wayWidth: { group: 'way', unit: 'px', min: 2, max: 14, step: 0.5, first: 5 },
  wayEdge: { group: 'way', ...percent, max: 100, first: 35 },
  // the first of each hue stands for the ink the way has for everybody, which is not the same by day and by night
  startHue: { group: 'way', ...hue, first: 260 },
  middleHue: { group: 'way', ...hue, first: 295 },
  endHue: { group: 'way', ...hue, first: 355 },
  wayColour: { group: 'way', ...percent, max: 150 },
  wayBright: { group: 'way', ...percent, min: 60, max: 140 },

  markerSize: { group: 'dots', ...percent, min: 60, max: 250 },
  beam: { group: 'dots', ...percent, max: 200 },
  startSize: { group: 'dots', ...percent, max: 250 },
  endSize: { group: 'dots', ...percent, max: 250 },
  stopSize: { group: 'dots', ...percent, min: 40, max: 250 },
  stopGrow: { group: 'dots', ...percent, max: 300 },
  stopHue: { group: 'dots', ...hue, first: 85 },
  stopWords: { group: 'dots', ...percent, min: 100, max: 180 },

  areaColour: { group: 'unsure', ...percent, max: 300 },
  areaHue: { group: 'unsure', ...hue, first: 295 },
  areaMelt: { group: 'unsure', ...percent },
  looseSize: { group: 'unsure', ...percent, max: 250 },
  looseApart: { group: 'unsure', ...percent, min: 60, max: 400 },
  guessWidth: { group: 'unsure', ...percent, min: 30, max: 150, first: 80 },
  guessDash: { group: 'unsure', ...percent, max: 600 },
  guessGap: { group: 'unsure', ...percent, min: 50, max: 300 },

  houseGlass: { group: 'glass', needs: 'solid', ...share, first: 50 },
  glassEdge: { group: 'glass', needs: 'solid', ...percent, max: 400 },
  hillGlass: { group: 'glass', needs: '3d', ...share, first: 65 },
  glassReach: { group: 'glass', needs: '3d', unit: 'px', min: 10, max: 160, step: 2, first: 44 },
  glassSoft: { group: 'glass', needs: '3d', ...share, first: 65 },
  glassWay: { group: 'glass', needs: '3d', ...share, first: 70 },
} satisfies Record<string, FineAmount>

export type FineKey = keyof typeof MAP_FINE
export type MapFine = Record<FineKey, number>

const isFineKey = (key: string): key is FineKey => key in MAP_FINE
export const FINE_KEYS = Object.keys(MAP_FINE).filter(isFineKey)
