import { ACTIVITY_EDIT } from '@/frontend/features/activity/config/activityEdit'
import type { ActivityPull, ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import { clamp } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityLaid {
  tile: ActivityTile
  seconds: number
  left: number
  width: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pulledStrip(strip: ActivityLaid[], { tile, side, id }: ActivityPull, times: number[]): ActivityLaid[] {
  const at = strip.findIndex((laid) => laid.tile === tile)
  const isEnd = side === 'to'
  const now = times[id] ?? 0
  const border = pxAt(strip, now)
  const [before, after] = [isEnd ? at : at - 1, isEnd ? at + 1 : at]
  return strip.map((laid, i) => {
    if (i === before) return { ...laid, width: Math.max(0, border - laid.left), seconds: now - laid.tile.began }
    const width = Math.max(0, laid.left + laid.width - border)
    if (i === after) return { ...laid, left: border, width, seconds: laid.tile.ended - now }
    return laid
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stripOf(tiles: ActivityTile[], room: number): ActivityLaid[] {
  const { leastTilePx, gapPx } = ACTIVITY_EDIT.strip
  const weights = tiles.map(({ began, ended }) => Math.sqrt(Math.max(1, ended - began)))
  const all = weights.reduce((sum, weight) => sum + weight, 0)
  const spare = Math.max(0, room - tiles.length * leastTilePx - (tiles.length - 1) * gapPx)
  let left = 0
  return tiles.map((tile, i) => {
    const width = leastTilePx + (spare * (weights[i] ?? 0)) / all
    const laid = { tile, seconds: tile.ended - tile.began, left, width }
    left += width + gapPx
    return laid
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pxAt(strip: ActivityLaid[], second: number): number {
  const at = strip.findLast(({ tile }) => tile.began <= second) ?? strip[0]
  if (!at) return 0
  const { began, ended } = at.tile
  return at.left + clamp((second - began) / Math.max(1, ended - began), 0, 1) * at.width
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function idAt(strip: ActivityLaid[], x: number, times: number[]): number {
  const at = strip.findLast(({ left }) => left <= x) ?? strip[0]
  if (!at) return 0
  const { began, ended, from, to } = at.tile
  const second = began + clamp((x - at.left) / at.width, 0, 1) * (ended - began)
  const next = times.findIndex((time, id) => id >= from && time >= second)
  return next < 0 ? to : Math.min(next, to)
}
