import { LIVE } from '@/config/activity'
import type { Track } from '@/domain/activity'
import type { Bar } from '@/rules/activity/liveWay'
import { alongAt } from '@/rules/activity/alongAt'
import type { Part, PartIs } from '@/rules/activity/partsOf'

const KMH = 3.6
const BARS: Record<PartIs, Bar['is']> = {
  gone: 'gone',
  stop: 'still',
  unsure: 'unsure',
  straight: 'unsure',
  break: 'none',
}

interface WayBar extends Bar {
  /** how much of the way was behind somebody, from 0 to 1 */
  share: number
}

interface Way {
  track: Track
  along: number[]
  parts: Part[]
}

// The strip of the card while it was recorded, for any time of the way: a full bar was gone, a hollow one is a guess, a dot
// stood still.
export function barsOver({ track, along, parts }: Way, from: number, to: number, count: number): WayBar[] {
  const long = (to - from) / count
  return Array.from({ length: count }, (_, i) => {
    const [begin, end] = [from + i * long, from + (i + 1) * long]
    const middle = (begin + end) / 2
    const part = parts.find(({ began, ended }) => middle >= began && middle <= ended)
    const is = part ? BARS[part.is] : 'none'
    const share = alongAt(track.t, along, middle) / (along.at(-1) || 1)
    if (is === 'none' || is === 'still') return { is, kmh: 0, share }
    const metres = alongAt(track.t, along, end) - alongAt(track.t, along, begin)
    return { is, share, kmh: Math.max(LIVE.barStill, (metres / long) * KMH) }
  })
}
