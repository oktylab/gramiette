import { type CustomRenderMethodInput, type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import { MAP_FOG } from '@/config/map'
import { AREA } from '@/config/offlineMap'
import { eyeOf } from '@/features/activity/map/eyeOf'
import { rgb } from '@/features/activity/map/houses/rgb'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import type { FogStyle } from '@/page/map/choices'
import type { Clearing } from './Clearings'
import { HEADS } from './cloudPicture'
import { MOST_CLEARINGS } from './fogShaders'
import { FOG_FORMS } from './fogStyles'

const SQUARES = 2 ** AREA.zoom
const SQUARE_PX = 512
const DEGREE = Math.PI / 180
// So far, in heights of the screen, a map that leans is seen.
const FAR = 24
// Each size of them is turned against the next, so that nobody sees the picture again.
const TURN = 1.1
// px across a place from which the fog has its full height. Seen from farther away it lies flatter, or a map that leans would
// show each opening beside its place.
const HIGH_PX = 200

interface Fog {
  style: FogStyle
  theme: MapTheme
  clearings: Clearing[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the shaders have to know of the map as it lies now, measured in squares from the one under its middle. The clouds lie
// fast on the land, and keep their size on the screen: from farther away larger ones take over.
export function fogOver(
  map: Canvas,
  { getProjectionData }: CustomRenderMethodInput,
  { style, theme, clearings }: Fog,
): Record<string, number | number[] | Float32Array> {
  const { cloud, edge, waves, sizes } = FOG_FORMS[style]
  const middle = MercatorCoordinate.fromLngLat(map.getCenter().wrap())
  const { x, y } = middle
  const [column, row] = [Math.floor(x * SQUARES), Math.floor(y * SQUARES)]
  const { mainMatrix } = getProjectionData({ tileID: { wrap: 0, canonical: { z: AREA.zoom, x: column, y: row } } })
  const px = 2 ** (AREA.zoom - map.getZoom()) / SQUARE_PX
  const near = clearings
    .map(({ x: left, y: top, across, open }) => {
      const half = across / 2
      return { block: [around(left + half - column), top + half - row, half], open }
    })
    .toSorted((a, b) => offOf(a.block) - offOf(b.block))
    .slice(0, MOST_CLEARINGS)
  const size = Math.log2(1 / (cloud * HEADS * px))
  const first = Math.floor(size)
  const sheets = [first - 1, first, first + 1, first + 2, first + 3].map((i) => sheetOf(i, column, row))
  const counts = sizes.map((much, i) => much * (1 - size + first) + (sizes[i - 1] ?? 0) * (size - first))
  const { inks, shadow } = MAP_FOG[theme]
  const [lean, turn] = [map.getPitch() * DEGREE, map.getBearing() * DEGREE]
  const eye = eyeOf(map) * px
  return {
    u_matrix: new Float32Array(mainMatrix),
    u_reach: FAR * map.getCanvas().clientHeight * px,
    u_ground: map.getCenterElevation(),
    u_turns: sheets.flatMap(({ turned }, i) => [...turned, counts[i - 1] ?? 0]),
    u_starts: sheets.flatMap(({ start }, i) => [...start, first - 1 + i]),
    u_eye: [
      x * SQUARES - column - Math.sin(turn) * Math.sin(lean) * eye,
      y * SQUARES - row + Math.cos(turn) * Math.sin(lean) * eye,
      Math.cos(lean) * eye,
    ],
    u_px: px,
    u_high: Math.min(1, (AREA.km * 1000 * middle.meterInMercatorCoordinateUnits() * SQUARES) / px / HIGH_PX),
    u_edge: edge,
    u_waves: waves,
    u_inks: inks.flatMap(rgb),
    u_shadow: shadow,
    u_count: near.length,
    ...(near.length && {
      u_blocks: near.flatMap(({ block }) => block),
      u_opens: near.flatMap(({ open }) => [open, 0, 0]),
    }),
  }
}

const offOf = ([x = 0, y = 0]: number[]): number => Math.hypot(x, y)
const part = (value: number): number => value - Math.floor(value)

// The short way round the world.
const around = (columns: number): number => columns - SQUARES * Math.round(columns / SQUARES)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One size of clouds, half as large as the one before it.
function sheetOf(i: number, column: number, row: number): { turned: number[]; start: number[] } {
  const [right, down] = [Math.cos(i * TURN) * 2 ** i, Math.sin(i * TURN) * 2 ** i]
  return {
    turned: [right, down],
    start: [part(right * column - down * row + i * 0.37), part(down * column + right * row + i * 0.71)],
  }
}
