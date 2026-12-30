import type { Hand } from '@/features/activity/map/mapView'

const BACK = { icon: 'gps', says: 'act.map.here' } as const

// How the button looks, and what the next tap does.
export const LIVE = {
  off: { icon: 'gps', says: 'act.map.ahead' },
  ahead: { icon: 'navigation', says: 'act.map.north' },
  turned: BACK,
  away: BACK,
  sent: BACK,
} as const satisfies Record<Hand, object>
// Of a way that is over: the same button, and it brings all of the way back.
export const WHOLE = { icon: 'gps', says: 'act.map.whole' } as const
