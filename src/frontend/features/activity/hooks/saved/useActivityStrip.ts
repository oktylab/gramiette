import { type RefObject, useEffect, useMemo } from 'react'
import { ACTIVITY_EDIT, type ActivitySide } from '@/frontend/features/activity/config/activityEdit'
import type { ActivityEditing } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { idAt, type ActivityLaid, pulledStrip, stripOf } from '@/frontend/features/activity/utils/edit/activityStrip'
import { reachOf } from '@/frontend/features/activity/utils/edit/activitySaid'
import { ownTimeOf } from '@/frontend/features/activity/utils/edit/activityTiles'
import { useUiSize } from '@/frontend/hooks/ui/useUiSize'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityStrip {
  ref: RefObject<HTMLDivElement | null>
  tiles: ActivityLaid[]
  chosen: { left: number; width: number } | null
  width: number
  sides: ActivitySide[]
  pullTo: (side: ActivitySide, x: number) => void
  letGo: () => void
  tapAt: (x: number) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityStrip(way: ActivitySavedWay, editing: ActivityEditing): ActivityStrip {
  const { tiles, tile, held, choose, hold, pull } = editing
  const { moments } = way
  const own = ownTimeOf(way.fixes)
  const [ref, { width: room }] = useUiSize()
  const strip = useMemo(() => stripOf(tiles, room - ACTIVITY_EDIT.strip.asidePx), [tiles, room])
  const shown = held ? pulledStrip(strip, held, moments) : strip
  const chosen = shown.find((laid) => laid.tile === tile)
  const end = strip.at(-1)
  const [left, width] = [chosen?.left ?? 0, chosen?.width ?? 0]
  const reachTo = (side: ActivitySide): [number, number] | null => tile && reachOf(tiles, tile, { side, own })

  useEffect(() => {
    const box = ref.current
    if (!box || !width || held) return
    const free = box.clientWidth - ACTIVITY_EDIT.strip.asidePx
    const isSeen = left >= box.scrollLeft && left + width <= box.scrollLeft + free
    const behavior = reducedMotion() ? 'auto' : 'smooth'
    if (!isSeen) box.scrollTo({ left: left - (free - width) / 2, behavior })
  }, [ref, left, width, held])

  return {
    ref,
    tiles: shown,
    chosen: chosen ?? null,
    width: end ? end.left + end.width : 0,
    sides: chosen ? ACTIVITY_EDIT.sides.filter(reachTo) : [],
    pullTo: (side, x) => {
      const reach = reachTo(side)
      if (!tile || !reach) return
      hold({ tile, side, id: Math.min(reach[1], Math.max(reach[0], idAt(strip, x, moments))) })
    },
    letGo: () => {
      if (held) pull(held)
      hold(null)
    },
    tapAt: (x) => {
      const under = strip.findLast((laid) => laid.left <= x)
      if (under && under.tile !== tile) choose(under.tile)
    },
  }
}
