import { useEffect, useMemo } from 'react'
import { ADDED } from '@/config/activity'
import { activities, type Activity } from '@/contracts/activities'
import type { ActivityKind, Correction, Fixes, Track } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import { useEditing } from '@/features/activity/edit/useEditing'
import type { Editing } from '@/features/activity/tiles/tileChanges'
import { ask } from '@/page/api/request'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useChange } from '@/page/api/useChange'
import { useData } from '@/page/api/useData'
import { openThings } from '@/page/gestures/pages/openThings'
import { fixesOfLine, rawOf } from '@/rules/activity/line/fixes'
import type { Place } from '@/rules/activity/line/line'
import { type Profile, profileOf } from '@/rules/activity/line/profile'
import type { Part } from '@/rules/activity/parts/Judge'
import { partsOf } from '@/rules/activity/parts/partsOf'
import { momentsOf, wayOf } from '@/rules/activity/way/wayOf'
import { shifted, withRoom } from '@/rules/activity/way/withRoom'

const NONE: Correction[] = []

export interface Corrections {
  all: Correction[]
  add: (correction: Correction) => void
  undo: () => void
}

export interface SavedWay {
  kind: ActivityKind
  recordedAt: number
  fixes: Fixes
  moments: number[]
  track: Track
  at: number[]
  parts: Part[]
  raw: Place[]
}

interface Saved {
  item: Activity
  way: SavedWay | null
  profile: Profile | null
  editing: Editing
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useCorrections(id: string, item: Activity | null): Corrections {
  const change = useChange()
  const [saved, tap] = useAtOnce(item?.corrections ?? NONE)
  const all = useMemo(() => shifted(saved, ADDED.places), [saved])
  const save = (corrections: Correction[]): void =>
    tap(corrections, 'corrections', () =>
      change({
        changed: activities,
        work: () => ask(activities.correct, { params: { id }, body: { corrections } }),
      }),
    )
  return {
    all,
    add: (correction) => save([...saved, ...shifted([correction], -ADDED.places)]),
    undo: () => save(saved.slice(0, -1)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useParts(item: Activity | null, corrections: Correction[]): SavedWay | null {
  const [recorded, line] = [item?.fixes ?? null, item?.track ?? null]
  const recordedAt = item ? Date.parse(item.startedAt) - item.startMoved * SECOND_MS : 0
  const read = useMemo(() => {
    if (!line) return null
    const readAs = (said: Correction[]): Omit<SavedWay, 'kind' | 'recordedAt'> | null => {
      const fixes = withRoom(recorded ?? fixesOfLine(line), said)
      const { track, at, jumps } = wayOf(fixes, said)
      if (!track) return null
      const parts = partsOf(fixes, { track, at, jumps }, said)
      return { fixes, moments: momentsOf(fixes, said), track, at, parts, raw: rawOf(fixes) }
    }
    return readAs(corrections) ?? readAs(corrections.slice(0, -1))
  }, [recorded, line, corrections])
  const kind = item?.kind ?? 'foot'
  return useMemo(() => read && { ...read, kind, recordedAt }, [read, kind, recordedAt])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useSavedWay(id: string): Saved {
  const { item } = useData(activities.get, { params: { id } })
  const corrections = useCorrections(id, item)
  const way = useParts(item, corrections.all)
  const editing = useEditing(way, corrections)
  const { isOpen, close } = editing
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `close` changes nothing else
  useEffect(() => (isOpen ? openThings.add(close) : undefined), [isOpen])
  return {
    item,
    way,
    profile: useMemo(() => way && profileOf(way.track), [way]),
    editing,
  }
}
