import { bendsOf, toTheRight } from './bendsOf'

// The end of the line that moves. It begins `aside` px to the right, as the line before it lies, and comes over to the dot.
export function endOf(points: { x: number; y: number }[], aside: number): Path2D {
  const dots = points.map((point, id) => ({ ...point, id }))
  const [middle, beside] = [toTheRight(dots, 0), toTheRight(dots, aside)]
  const last = middle.length - 1
  const piece = middle.map((dot, i) => {
    const share = last ? 1 - i / last : 0
    const to = beside[i] ?? dot
    return { ...dot, x: dot.x + (to.x - dot.x) * share, y: dot.y + (to.y - dot.y) * share }
  })
  const path = new Path2D()
  for (const [i, { from, over, to }] of bendsOf(piece).entries()) {
    if (!i) path.moveTo(from.x, from.y)
    path.quadraticCurveTo(over.x, over.y, to.x, to.y)
  }
  return path
}
