import type { StopAt } from './stopAfter'

// How far the panel is from where what counts is seen to where it is out of the way of the map: 0 to 1.
export function howLow(stops: StopAt[], at: number): number {
  const [half, down] = [stops.find(({ stop }) => stop === 'half'), stops.find(({ stop }) => stop === 'down')]
  if (!half || !down || at <= half.at) return 0
  return Math.min(1, (at - half.at) / (down.at - half.at))
}
