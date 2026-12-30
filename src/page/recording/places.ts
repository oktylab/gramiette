import type { ActivityClock, Fixes } from '@/domain/activity'

export const NO_FIXES: Fixes = { t: [], lat: [], lon: [], h: [], acc: [], air: [], speed: [], after: [] }

export interface Notice {
  title: string
  pause: string
  resume: string
  paused: string
  unitM: number
  unit: string
  language: string
}

export interface Run {
  id: string
  startedAt: string
  seconds: number
  notice: Notice
}

export interface Read {
  lines: string[]
  clock: ActivityClock | null
  isOff: boolean
}

export interface Noticed {
  lat?: number
  lon?: number
  acc?: number
  isOld?: boolean
  heading?: number
  isOff?: boolean
}

export type Allowed = 'yes' | 'no' | 'unasked'

export interface Places {
  allowed: () => Promise<Allowed>
  ask: () => Promise<boolean>
  watch: (onNoticed: (noticed: Noticed) => void) => () => void
  openSettings: () => Promise<void>
  turnOn: () => Promise<boolean>
  start: (run: Run) => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  stop: () => Promise<void>
  read: (id: string, known: number) => Promise<Read>
}
