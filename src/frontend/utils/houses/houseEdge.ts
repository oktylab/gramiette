import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { HOUSE_OUTLINE, HOUSE_ROOF } from '@/frontend/config/houses/houseMesh'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function placesOnEdge(ring: number[], across: number): UiPoint[] {
  if (!isOnLine(ring, across)) return []
  return [0, across].flatMap((line) => [
    ...(isLong(ring, 0, { line, across }) ? crossingsOf(ring, 0, line).map((y) => ({ x: line, y })) : []),
    ...(isLong(ring, 1, { line, across }) ? crossingsOf(ring, 1, line).map((x) => ({ x, y: line })) : []),
  ])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function crossingsOf(ring: number[], along: 0 | 1, line: number, crossings: number[] = []): number[] {
  let come = ring.length - HOUSE_OUTLINE.wallNumbers
  for (let go = 0; go < ring.length; go += HOUSE_OUTLINE.wallNumbers) {
    const [from, to] = [ring[come + along] ?? 0, ring[go + along] ?? 0]
    const [beside, next] = [ring[come + 1 - along] ?? 0, ring[go + 1 - along] ?? 0]
    if (from < line !== to < line) crossings.push(beside + ((next - beside) * (line - from)) / (to - from))
    come = go
  }
  return crossings
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOnLine(ring: number[], across: number): boolean {
  for (let i = 0; i < ring.length; i += HOUSE_OUTLINE.wallNumbers) {
    const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
    if (x < 0 || y < 0 || x >= across || y >= across) return true
  }
  return false
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isLong(ring: number[], along: 0 | 1, { line, across }: { line: number; across: number }): boolean {
  for (let i = along; i < ring.length; i += HOUSE_OUTLINE.wallNumbers)
    if (Math.abs((ring[i] ?? 0) - line) > HOUSE_ROOF.seenOfTile * across - 0.01) return true
  return false
}
