import { KMH } from '@/domain/units'
import { LIVE } from '@/config/activity'
import type { Track } from '@/domain/activity'
import { alongAt } from '@/rules/activity/line/line'
import type { Bar } from '@/rules/activity/liveWay'
import type { Part, PartIs } from '@/rules/activity/parts/Judge'

const BAR_OF_PART: Record<PartIs, Bar['is']> = {
  gone: 'gone',
  stop: 'still',
  unsure: 'unsure',
  straight: 'unsure',
  break: 'none',
}

interface WayBar extends Bar {
  share: number
}

interface Way {
  track: Track
  along: number[]
  parts: Part[]
}

export interface GraphBar extends Pick<Bar, 'is' | 'kmh'> {
  share: number
}

export function barsOver({ track, along, parts }: Way, from: number, to: number, count: number): WayBar[] {
  const long = (to - from) / count
  return Array.from({ length: count }, (_, i) => {
    const [begin, end] = [from + i * long, from + (i + 1) * long]
    const middle = (begin + end) / 2
    const part = parts.find(({ began, ended }) => middle >= began && middle <= ended)
    const is = part ? BAR_OF_PART[part.is] : 'none'
    const share = alongAt(track.t, along, middle) / (along.at(-1) || 1)
    if (is === 'none' || is === 'still') return { is, kmh: 0, share }
    const metres = alongAt(track.t, along, end) - alongAt(track.t, along, begin)
    return { is, share, kmh: Math.max(LIVE.barStill, (metres / long) * KMH) }
  })
}
