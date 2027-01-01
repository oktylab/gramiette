import type { ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ReactElement } from 'react'
import {
  ACTIVITY_TILE_LOOKS,
  ACTIVITY_TILE_SIDE_LOOKS,
  type ActivitySide,
} from '@/frontend/features/activity/config/activityEdit'
import { useActivityWayInk } from '@/frontend/features/activity/hooks/map/useActivityWayInk'
import { activityClockText } from '@/frontend/features/activity/utils/view/activityClockText'
import { inkAlong } from '@/frontend/utils/map/mapInk'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { ActivityEditTileLength } from './ActivityEditTileLength'
import type { ActivityLaid } from '@/frontend/features/activity/utils/edit/activityStrip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditTileProps {
  laid: ActivityLaid
  way: ActivitySavedWay
  name: string
  clock: (from: number, to?: number) => string
  isChosen: boolean
  isFirst: boolean
  isLast: boolean
  beside: Record<ActivitySide, boolean>
  onPick: (tile: ActivityTile) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditTile(props: ActivityEditTileProps): ReactElement {
  const { laid, way, name, clock, isChosen, isFirst, isLast, beside, onPick } = props
  const ink = useActivityWayInk()
  const { tile, seconds, left, width } = laid
  const { is, from, to, began, ended } = tile
  const [start = 0, end = 0] = [way.parts[0]?.began, way.parts.at(-1)?.ended]
  const all = Math.max(1, end - start)
  const [first, last] = [inkAlong(ink, (began - start) / all), inkAlong(ink, (ended - start) / all)]
  const grounds = { go: `linear-gradient(90deg, ${first}, ${last})`, stop: ink.stop, guess: undefined, out: undefined }
  const isGuess = is === 'guess'
  const sideOf = (side: ActivitySide): keyof typeof ACTIVITY_TILE_SIDE_LOOKS => {
    if (isChosen) return 'chosen'
    if (beside[side]) return 'beside'
    return isGuess ? 'guess' : 'plain'
  }
  return (
    <button
      type="button"
      className={uiLooks(
        '@container absolute inset-y-0 flex items-center justify-center gap-5 overflow-hidden text-14 font-620 whitespace-nowrap tabular-nums transition-[left,width] duration-med ease-soft',
        'before:absolute before:inset-x-0 before:inset-y-8 before:-z-1 before:rounded-[6px]',
        isFirst && 'before:rounded-s-[10px]',
        isLast && 'before:rounded-e-[10px]',
        isGuess ? 'before:bg-(--edge)/24' : 'before:[background:var(--ground)]',
        ACTIVITY_TILE_LOOKS[is],
        ACTIVITY_TILE_SIDE_LOOKS[sideOf('from')].from,
        ACTIVITY_TILE_SIDE_LOOKS[sideOf('to')].to,
      )}
      aria-pressed={isChosen}
      aria-label={`${name}, ${clock(from, to)}`}
      style={{ left, width, '--ground': grounds[is], '--edge': first, ...(is === 'go' && { color: ink.halo }) }}
      onClick={() => onPick(tile)}
    >
      <ActivityEditTileLength of={tile.name} lasted={activityClockText(seconds)} />
    </button>
  )
}
