import { useMemo, useState } from 'react'
import { useActivityDots } from './useActivityDots'
import { useActivitySteps } from './useActivitySteps'
import type { ActivityEditing, ActivityPull, ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivityCorrections, ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { drawnLineOf, placeAt } from '@/frontend/features/activity/utils/edit/activityShape'
import { tileChanges } from '@/frontend/features/activity/utils/edit/activityTileChanges'
import {
  partBordersOf,
  firstOf,
  ownTimeOf,
  tileAt,
  tilesOf,
} from '@/frontend/features/activity/utils/edit/activityTiles'
import type { LinePlace } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Open {
  isOpen: boolean
  turn: (isOpen: boolean) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityEditing(
  way: ActivitySavedWay | null,
  corrections: ActivityCorrections,
  { isOpen, turn }: Open,
): ActivityEditing {
  const [held, setHeld] = useState<ActivityPull | null>(null)
  const [focus, setFocus] = useState<LinePlace[] | null>(null)
  const { borders, chosen, made, begin, mark, change, takeBack } = useActivitySteps(way, corrections)
  const tiles = useMemo(() => (way ? tilesOf(way.parts, borders, way.moments) : []), [way, borders])
  const tile = chosen && tileAt(tiles, chosen)
  const { bendable, shape } = useActivityDots(way, { tiles, tile, corrections: corrections.all, made })

  function choose(next: ActivityTile): void {
    mark({ from: next.from, to: next.to })
    const places = way ? drawnLineOf(way, next).map(({ place }) => place) : []
    setFocus(next.is === 'stop' ? places.slice(0, 1) : places)
  }
  function open(): void {
    if (!way) return
    const cuts = partBordersOf(way.parts, ownTimeOf(way.fixes))
    begin({ borders: cuts, chosen: firstOf(tilesOf(way.parts, cuts, way.moments)) })
    setFocus(way.parts.flatMap(({ places }) => places))
    turn(true)
  }
  function close(): void {
    turn(false)
    setFocus(null)
    begin()
  }

  return {
    isOpen,
    tiles,
    tile,
    held,
    shown: {
      at: held && way && placeAt(way, held.id),
      marked: held ? { from: held.tile.from, to: held.tile.to, [held.side]: held.id } : tile,
      focus,
      bendable: held ? null : bendable,
      touch: {
        tapped: (id) => {
          const next = tileAt(tiles, { from: id, to: id + 1 })
          if (next && next !== tile) choose(next)
        },
        shaped: (shaped) => !!tile && change({ ...shape(shaped), before: tile, ends: tile }),
      },
    },
    open,
    close,
    choose,
    hold: setHeld,
    ...tileChanges(way, { tiles, tile, change, see: setFocus }),
    undo: takeBack,
  }
}
