import { ACTIVITY_AREA_ROOFS } from '@/frontend/features/activity/config/activityMap'
import { uiEased } from '@/frontend/utils/ui/uiEased'
import { apart } from '@/shared/calculations/activity/equations/xy'
import { clamp } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityAreaShape {
  id: string
  kind: 'plan' | 'street' | 'floor' | 'face' | 'ridge'
  d: string
  isHere: boolean
  ink?: Record<`--${string}`, number>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type ShapesAt = (share: number) => ActivityAreaShape[]

type Dot = [number, number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const seen = ([east, south]: Dot, up = 0): Dot => {
  const near = 700 / (700 - 0.43 * south - 0.34 * up)
  return [52 + 0.55 * east * near, 58 + (0.34 * south - 0.43 * up) * near]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const placed = (steps: number[], spin: number): Dot[] => {
  const [along, aside] = [Math.cos(spin) / 2, Math.sin(spin) / 2]
  let [x, y] = [0, 0]
  return Array.from({ length: steps.length / 2 }, (_, i) => {
    x += steps[2 * i] ?? 0
    y += steps[2 * i + 1] ?? 0
    return [x * along - y * aside, x * aside + y * along]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const turnOf = (dots: Dot[], reach: number): number =>
  Math.min(0.98, dots.reduce((sum, [east, south]) => sum + (east ** 2 + south ** 2) / reach ** 2, 0) / dots.length)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const between = (a: Dot, b: Dot): Dot => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

const line = (dots: Dot[]): string => `M${dots.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const areaOf = (ring: Dot[]): number =>
  ring.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = ring[(i + 1) % ring.length] ?? [0, 0]
    return sum + (x * nextY - nextX * y) / 2
  }, 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityAreaStreets(streets: number[][], spin: number): ShapesAt {
  const lines = streets
    .map(([wide = 0, ...steps], i) => ({ i, wide, dots: placed(steps, spin) }))
    .filter(({ dots }) => dots.some(([east, south]) => Math.abs(east) < 170 && Math.abs(south) < 170))
    .toSorted((a, b) => a.wide - b.wide)
    .map(({ i, wide, dots }) => ({
      id: `${i}`,
      wide: 0.19 * wide,
      d: line(dots.map(([east, south]) => [52 + 0.34 * east, 52 + 0.34 * south])),
      turn: turnOf(dots, 215),
    }))
  const plan = lines.map(({ d }) => d).join('')
  return (share) => [
    { id: 'plan', kind: 'plan', d: plan, isHere: true },
    ...lines.map(({ id, d, wide, turn }) => ({
      id,
      kind: 'street' as const,
      d,
      isHere: turn < share,
      ink: { '--wide': wide },
    })),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function facesOf(ring: Dot[], top: number, grown: number): { isRoof: boolean; shade: number; d: string }[] {
  const [a = [0, 0], b = [0, 0], c = [0, 0], d = [0, 0]] = ring
  const isLong = apart(a, b) + apart(c, d) > apart(b, c) + apart(d, a)
  const corners: [Dot, Dot, Dot, Dot] = isLong ? [a, b, c, d] : [b, c, d, a]
  const [first, second, third, fourth] = corners
  const isPitched = ring.length === 4 && top < 10 && Math.abs(areaOf(ring)) < 110
  const rise = isPitched ? Math.min(2.5, 0.42 * apart(second, third)) : 0
  const [eaves, tip] = [(top - rise / 2) * grown, (top + rise / 2) * grown]
  const [from, to] = [between(fourth, first), between(second, third)]
  const walls = ring.flatMap((one, i) => {
    const next = ring[(i + 1) % ring.length] ?? one
    if ((one[0] - next[0]) * Math.sign(areaOf(ring)) <= 0) return []
    const isGable = isPitched && (i % 2 === 1) === isLong
    const ridge = isGable ? [seen(between(one, next), tip)] : []
    const east = ((next[1] - one[1]) * Math.sign(areaOf(ring))) / apart(one, next)
    const d = `${line([seen(one), seen(one, eaves), ...ridge, seen(next, eaves), seen(next)])}Z`
    return [{ isEast: east > 0, d }]
  })
  const sides = [false, true].map((isEast) => ({
    isRoof: false,
    shade: isEast ? 46 : 16,
    d: walls.flatMap((wall) => (wall.isEast === isEast ? [wall.d] : [])).join(''),
  }))
  if (!rise) return [...sides, { isRoof: true, shade: 8, d: `${line(ring.map((dot) => seen(dot, eaves)))}Z` }]
  const slopes = [
    [first, second, to, from],
    [third, fourth, from, to],
  ] as const
  const roofs = slopes
    .map(([one, two, far, near]) => {
      const [out, ridge] = [between(one, two), between(far, near)]
      const [east, south] = [out[0] - ridge[0], out[1] - ridge[1]].map((way) => way / apart(out, ridge))
      const d = `${line([seen(one, eaves), seen(two, eaves), seen(far, tip), seen(near, tip)])}Z`
      return { isRoof: true, shade: 16 + 15 * (0.8 * (east ?? 0) - 0.6 * (south ?? 0)), south: south ?? 0, d }
    })
    .toSorted((one, two) => one.south - two.south)
  return [...sides, ...roofs]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityAreaHouses(houses: number[][], spin: number): ShapesAt {
  const lots = houses
    .map(([top = 0, ...steps], i) => {
      const ring = placed(steps, spin)
      const south = ring.reduce((sum, dot) => sum + dot[1], 0) / ring.length
      const [hue = 0, full = 0] = ACTIVITY_AREA_ROOFS[(i * 3) % ACTIVITY_AREA_ROOFS.length] ?? []
      return { i, top: 0.65 * top, ring, south, hue, full }
    })
    .filter(({ ring, top }) => {
      const dots = [...ring.map((dot) => seen(dot)), ...ring.map((dot) => seen(dot, top))]
      return dots.some(([x, y]) => x > 0 && x < 104 && y > 0 && y < 104)
    })
    .toSorted((a, b) => a.south - b.south)
  const plan = lots.map(({ ring }) => `${line(ring.map((dot) => seen(dot)))}Z`).join('')
  const faces = lots.flatMap(({ i, top, ring, hue, full }) => {
    const [turn, flat] = [turnOf(ring, 165), facesOf(ring, top, 0)]
    return facesOf(ring, top, 1).flatMap(({ isRoof, shade, d }, n) => {
      const ink = { '--hue': hue, '--full': isRoof ? full : 10, '--shade': shade }
      return d ? [{ id: `${i} ${n}`, d, flat: flat[n]?.d ?? d, turn, ink }] : []
    })
  })
  return (share) => [
    { id: 'floors', kind: 'floor', d: plan, isHere: true },
    ...faces.map(({ id, d, flat, turn, ink }) => {
      const isHere = turn < share
      return { id, kind: 'face' as const, d: isHere ? d : flat, isHere, ink }
    }),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function groundAt(from: number[], east: number, south: number): number {
  const across = Math.sqrt(from.length)
  const [x, y] = [east, south].map((on) => clamp(((on + 1) / 2) * (across - 1), 0, across - 1.001))
  const [left, top] = [Math.floor(x ?? 0), Math.floor(y ?? 0)]
  const [u, v, one] = [(x ?? 0) - left, (y ?? 0) - top, top * across + left]
  const upper = (from[one] ?? 0) * (1 - u) + (from[one + 1] ?? 0) * u
  const lower = (from[one + across] ?? 0) * (1 - u) + (from[one + across + 1] ?? 0) * u
  return upper * (1 - v) + lower * v
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityAreaHills(land: number[], spin: number): ShapesAt {
  let height = 0
  const ups = land.map((step) => (height += step) / 4)
  const [along, aside] = [Math.cos(spin) / 84, Math.sin(spin) / 84]
  const rows = Array.from({ length: 36 }, (_, j) =>
    Array.from({ length: 57 }, (_one, i) => {
      const [east, south] = [2.1 * (i - 28), 5 * j - 88]
      const there = [east * along - south * aside, east * aside + south * along] as const
      const near = 700 / (700 - 0.7 * south)
      return {
        x: 52 + east * near,
        y: 50 + 0.62 * south * near,
        up: 0.78 * near * groundAt(ups, ...there),
        turn: Math.min(0.98, (east / 76) ** 2 + (south / 103) ** 2),
      }
    }),
  )
  return (share) =>
    rows.map((row, j) => {
      const dots = row.map(({ x, y, up, turn }): Dot => [
        x,
        y - up * (0.3 + 0.7 * uiEased((share - 0.75 * turn) / 0.25)),
      ])
      return { id: `${j}`, kind: 'ridge', d: `${line(dots)}V300H-60Z`, isHere: true, ink: { '--share': share } }
    })
}
