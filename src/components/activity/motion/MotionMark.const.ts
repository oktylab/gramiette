import type { Motion } from '@/rules/activity/liveWay'

export type Shown = Motion | 'paused'

export const ICONS: Record<Shown, string> = {
  finding: 'crosshair',
  unsure: 'crosshair',
  lost: 'gpsOff',
  still: 'stand',
  paused: 'pause',
  walk: 'walk',
  run: 'run',
  cycle: 'cycle',
}

// Metres and time grow now.
export const IS_COUNTED: Record<Shown, boolean> = {
  finding: false,
  unsure: false,
  lost: false,
  still: false,
  paused: false,
  walk: true,
  run: true,
  cycle: true,
}
