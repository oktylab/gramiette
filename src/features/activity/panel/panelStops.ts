const HEIGHTS = { ready: 640, going: 0, saved: 600, editing: 0 } as const

const LEAST_PICTURE = 200

const LEAST_PULL = 90

const FLICK = 500

export type PanelSize = keyof typeof HEIGHTS

export type PanelStop = 'up' | 'half' | 'down'

interface Needs {
  half: number
  down: number
}

export type PanelHeights = Record<PanelStop, number>

export interface StopAt {
  stop: PanelStop
  at: number
}

export const slide = (at: number): { transform: string } => ({ transform: `translateY(${at}px)` })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heightsIn(screen: number, size: PanelSize, needs: Needs): PanelHeights {
  const most = Math.max(0, screen - LEAST_PICTURE)
  const half = Math.min(needs.half, most)
  const down = size === 'editing' ? half : Math.min(needs.down, half)
  if (!HEIGHTS[size]) return { up: half, half, down }
  return { up: Math.max(half + LEAST_PULL, Math.min(HEIGHTS[size], most)), half, down }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function howLow(stops: StopAt[], at: number): number {
  const [half, down] = [stops.find(({ stop }) => stop === 'half'), stops.find(({ stop }) => stop === 'down')]
  if (!half || !down || at <= half.at) return 0
  return Math.min(1, (at - half.at) / (down.at - half.at))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stopAfter(stops: StopAt[], at: number, speed: number): StopAt | undefined {
  if (speed > FLICK) return stops.find((one) => one.at >= at) ?? stops.at(-1)
  if (speed < -FLICK) return stops.findLast((one) => one.at <= at) ?? stops[0]
  return stops.toSorted((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0]
}
