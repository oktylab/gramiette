import type { ReactElement } from 'react'
import { ActivityEditAdd } from './ActivityEditAdd'
import { ActivityEditEnd } from './ActivityEditEnd'
import { ActivityEditTile } from './ActivityEditTile'
import { ActivityEditWhen } from './ActivityEditWhen'
import { ACTIVITY_EDIT } from '@/frontend/features/activity/config/activityEdit'
import { useActivityStrip } from '@/frontend/features/activity/hooks/saved/useActivityStrip'
import { useActivityClock } from '@/frontend/features/activity/hooks/saved/useActivityClock'
import type { ActivityEditing } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { tileName } from '@/frontend/features/activity/utils/edit/activityTiles'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditStripProps {
  way: ActivitySavedWay
  editing: ActivityEditing
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditStrip({ way, editing }: ActivityEditStripProps): ReactElement {
  const { t } = useApp()
  const clock = useActivityClock(way)
  const { tile, held, shown, choose, time, add } = editing
  const { ref, tiles, chosen, width, sides, pullTo, letGo, tapAt } = useActivityStrip(way, editing)
  const isChosenAt = (i: number): boolean => !!tile && tiles[i]?.tile === tile
  return (
    <div
      ref={ref}
      className="-mx-20 -mt-12 no-scrollbar touch-pan-x overflow-x-auto overflow-y-hidden overscroll-contain px-46 pt-[calc(1.75rem+12px)] low:mr-0"
    >
      <div
        className="relative h-[max(44px,calc(1.75rem+16px))] data-held:*:transition-none"
        style={{ width }}
        data-held={held ? '' : undefined}
      >
        {ACTIVITY_EDIT.sides.map((side) => add[side] && <ActivityEditAdd key={side} side={side} onAdd={add[side]} />)}
        {tiles.map((laid, i) => (
          <ActivityEditTile
            key={i}
            {...{ laid, way, clock }}
            name={t(tileName(laid.tile.name, way.kind))}
            isChosen={laid.tile === tile}
            isFirst={i === 0}
            isLast={i === tiles.length - 1}
            beside={{ from: isChosenAt(i - 1), to: isChosenAt(i + 1) }}
            onPick={choose}
          />
        ))}
        {chosen && (
          <span
            className="pointer-events-none absolute inset-y-5 rounded-[9px] shadow-[inset_0_0_0_3px_var(--color-label),0_0_0_2px_var(--color-layer)] transition-[left,width] duration-med ease-soft"
            style={{ left: chosen.left, width: chosen.width }}
          />
        )}
        {tile && chosen && (
          <ActivityEditWhen
            {...{ way, tile }}
            ends={shown.marked ?? tile}
            onTime={time}
            at={(100 * (chosen.left + chosen.width / 2)) / width}
          />
        )}
        {chosen &&
          sides.map((side) => (
            <ActivityEditEnd
              key={side}
              side={side}
              x={side === 'from' ? chosen.left : chosen.left + chosen.width}
              width={width}
              label={t(side === 'from' ? 'activity.edit.begin' : 'activity.edit.end')}
              onPull={(x) => pullTo(side, x)}
              onDone={letGo}
              onClick={tapAt}
            />
          ))}
      </div>
    </div>
  )
}
