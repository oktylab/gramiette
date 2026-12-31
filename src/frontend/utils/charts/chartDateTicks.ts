import { daysBetween } from '@/shared/utils/days'
import { type ChartGeometry, textWidth } from './chartGeometry'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface DateTick {
  i: number
  kind: 'day' | 'month'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NamePlace {
  x: number
  textAnchor: 'start' | 'middle' | 'end'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dateTicks(dates: string[], room: number): DateTick[] {
  const [first, last] = [dates[0], dates.at(-1)]
  if (!first || !last) return []
  if (dates.length === 1) return [{ i: 0, kind: 'day' }]
  const most = Math.max(2, room)
  const months = dates.flatMap((date, i) => (date.endsWith('-01') ? [i] : []))
  if (daysBetween(first, last) >= 60 && months.length >= 2) {
    const every = Math.ceil(months.length / most)
    return months.filter((_, k) => (months.length - 1 - k) % every === 0).map((i) => ({ i, kind: 'month' }))
  }
  const count = Math.min(most, 3, dates.length)
  const gap = (dates.length - 1) / (count - 1)
  return Array.from({ length: count }, (_, k) => ({ i: Math.round(k * gap), kind: 'day' }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function namePlace(name: string, i: number, count: number, g: ChartGeometry): NamePlace {
  const x = g.x(i)
  const half = textWidth(name.length, g.font) / 2
  const isPacked = g.slot < 2 * half
  const edge = g.left + (isPacked ? g.font : 0)
  if ((isPacked && i === 0) || x - half < edge) return { x: g.left, textAnchor: 'start' }
  if ((isPacked && i === count - 1) || x + half > g.right) return { x: g.right, textAnchor: 'end' }
  return { x, textAnchor: 'middle' }
}
