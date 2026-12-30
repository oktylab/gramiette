import type { MapFine } from '@/config/mapFine'

const APART = 7.5

const DOT = 2.3

interface Point {
  x: number
  y: number
}

export function drawScatter(
  pen: CanvasRenderingContext2D,
  piece: Point[],
  { color, flat, fine }: { color: string; flat: number; fine: MapFine },
): void {
  const [radius, apart] = [(DOT * fine.looseSize) / 100, (APART * fine.looseApart) / 100]
  const dots: Point[] = []
  for (const one of piece.slice(1, -1)) {
    if (dots.every((dot) => Math.hypot(dot.x - one.x, (dot.y - one.y) / flat) >= apart)) dots.push(one)
  }
  const path = new Path2D()
  for (const { x, y } of dots) {
    path.moveTo(x + radius, y)
    path.ellipse(x, y, radius, radius * Math.max(0.75, flat), 0, 0, 2 * Math.PI)
  }
  pen.fillStyle = color
  pen.fill(path)
}
