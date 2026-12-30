import type { ActivityClock, Fixes } from '@/domain/activity'

// What the notice of the phone says while it records, in the language of the person.
export interface Notice {
  title: string
  pause: string
  resume: string
  /** under the distance while it stands */
  paused: string
  /** metres in one of `unit` */
  unitM: number
  unit: string
  /** the distance is written as it is there */
  language: string
}

export interface Run {
  id: string
  startedAt: string
  /** when it was paused before it is recorded again, what the clock had counted */
  seconds: number
  notice: Notice
}

export interface Read {
  /** those after the ones that are known, one a line: seconds, latitude, longitude, height, accuracy, pressure, break, speed,
   *  degrees from north that it pointed to */
  lines: string[]
  /** the clock of the recorder, which the notice can stop; null when it does not record this activity */
  clock: ActivityClock | null
  /** the phone does not say where it is: refused, or switched off */
  isOff: boolean
}

// One thing the phone noticed: where it is, which way it points, or that location is switched off or on.
export interface Noticed {
  lat?: number
  lon?: number
  /** metres it may be off */
  acc?: number
  /** from before, and not where the phone is now */
  isOld?: boolean
  /** degrees from north */
  heading?: number
  isOff?: boolean
}

export type Allowed = 'yes' | 'no' | 'unasked'

// Where the places come from: the phone's own recorder, or a browser as long as the page is open.
export interface Places {
  allowed: () => Promise<Allowed>
  /** asks the person; false when they refuse */
  ask: () => Promise<boolean>
  /** says where the phone is and which way it points, without recording, until what it returns is called */
  watch: (onNoticed: (noticed: Noticed) => void) => () => void
  /** where a refusal can be taken back */
  openSettings: () => Promise<void>
  /** when location is off, the phone asks to switch it on; answers whether it is on then */
  turnOn: () => Promise<boolean>
  start: (run: Run) => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  /** what was recorded stays until the next one starts */
  stop: () => Promise<void>
  read: (id: string, known: number) => Promise<Read>
}

export const NO_FIXES: Fixes = { t: [], lat: [], lon: [], h: [], acc: [], air: [], speed: [], after: [] }

const FIELDS = 9
// What 2.0.2 and those before it wrote: not which way the phone pointed.
const OLDER_FIELDS = 8

// A new object, because the screen compares. A line that was cut off when the phone died is left out.
export function withLines(fixes: Fixes, lines: string[]): Fixes {
  const heading = [...(fixes.heading ?? fixes.t.map(() => null))]
  const all: Fixes = {
    ...fixes,
    t: [...fixes.t],
    lat: [...fixes.lat],
    lon: [...fixes.lon],
    h: [...fixes.h],
    acc: [...fixes.acc],
    air: [...fixes.air],
    speed: [...fixes.speed],
    heading,
    after: [...fixes.after],
  }
  for (const line of lines) {
    const fields = line.split(',')
    const [t, lat, lon, h, acc, air, , speed, turn] = fields.map((field) => (field === '' ? null : Number(field)))
    if (fields.length !== FIELDS && fields.length !== OLDER_FIELDS) continue
    if (!isKnown(t) || !isKnown(lat) || !isKnown(lon) || !isKnown(acc)) continue
    if (fields[6] === '1' && all.t.length) all.after.push(all.t.length)
    all.t.push(t)
    all.lat.push(lat)
    all.lon.push(lon)
    all.h.push(isKnown(h) ? h : null)
    all.acc.push(acc)
    all.air.push(isKnown(air) ? air : null)
    all.speed.push(isKnown(speed) ? speed : null)
    heading.push(isKnown(turn) ? turn : null)
  }
  return { ...all, ground: upToNow(fixes.ground, all.t.length) }
}

const isKnown = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value)

// The map has said nothing yet of the places that are new.
const upToNow = (ground: Fixes['ground'], places: number): Fixes['ground'] =>
  ground && Array.from({ length: places }, (_, i) => ground[i] ?? null)
