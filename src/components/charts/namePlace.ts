import { type Geometry, textWidth } from './geometry'

interface NamePlace {
  x: number
  textAnchor: 'start' | 'middle' | 'end'
}

// Below its place, but never over an edge. Among many days the first and the last name end where the plot does.
export function namePlace(name: string, i: number, count: number, g: Geometry): NamePlace {
  const x = g.x(i)
  const half = textWidth(name.length, g.font) / 2
  const isPacked = g.slot < 2 * half
  // A name a few px from the edge goes to it, in line with the text above the chart.
  const edge = g.left + (isPacked ? g.font : 0)
  if ((isPacked && i === 0) || x - half < edge) return { x: g.left, textAnchor: 'start' }
  if ((isPacked && i === count - 1) || x + half > g.right) return { x: g.right, textAnchor: 'end' }
  return { x, textAnchor: 'middle' }
}
