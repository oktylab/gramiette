import { LIVE } from '@/config/activity'
import type { Track } from '@/domain/activity'
import type { Bar } from '@/rules/activity/liveWay'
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function alongAt(t: number[], along: number[], at: number): number {
  let [low, high] = [0, t.length - 1]
  if (at <= (t[low] ?? 0)) return 0
  if (at >= (t[high] ?? 0)) return along[high] ?? 0
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if ((t[middle] ?? 0) <= at) low = middle
    else high = middle
  }
  const [began = 0, ended = 0] = [t[low], t[high]]
  const [before = 0, after = 0] = [along[low], along[high]]
  return before + (ended > began ? (at - began) / (ended - began) : 0) * (after - before)
}
