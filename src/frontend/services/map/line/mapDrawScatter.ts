import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { MAP_LOOSE } from '@/frontend/config/map/mapLine'
import type { MapFine } from '@/frontend/config/map/mapFine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapDrawScatter(
  pen: CanvasRenderingContext2D,
  piece: UiPoint[],
  { color, flat, fine }: { color: string; flat: number; fine: MapFine },
): void {
  const [radius, apart] = [(MAP_LOOSE.radiusPx * fine.looseSize) / 100, (MAP_LOOSE.apartPx * fine.looseApart) / 100]
  const dots: UiPoint[] = []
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
