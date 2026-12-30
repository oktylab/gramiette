import type { ShownWay } from '@/features/activity/map/way/shownWay'
import { clockText } from '@/page/format/clockText'
import { SECOND_MS } from '@/domain/days'
import type { Fmt } from '@/page/format/format'
import type { Scale } from './LineScale'

// The plain line goes from its first ink to its last, as the time went on.
export function timesOf({ track }: ShownWay, began: number, fmt: Fmt): Scale {
  const timeAt = (seconds: number): string => fmt.time(new Date(began + seconds * SECOND_MS))
  const [first = 0, last = 0] = [track.t[0], track.t.at(-1)]
  const [start, finish] = [timeAt(first), timeAt(last)]
  // within one minute the clock says the same twice
  const [low, high] = start === finish ? [clockText(0), clockText(last - first)] : [start, finish]
  return { low, high, from: 0, to: 1 }
}
