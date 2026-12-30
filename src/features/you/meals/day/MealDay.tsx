import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { DAY_MINUTES } from '@/rules/days/clock'
import { bordersOf } from './bandLayout'
import { DayRuler } from './DayRuler'
import { MealBlock } from './MealBlock'
import { MealBorder } from './MealBorder'
import type { MealBand } from '@/features/you/meals/mealBands'
import { PER_MINUTE } from './MealDay.const'
import { useBandDrag } from './useBandDrag'

interface MealDayProps {
  bands: MealBand[]
  onKeep: (bands: MealBand[]) => unknown
  onOpen: (id: string) => void
}

// The day from its start to its end, divided among the meals. A border is pulled to change the hours on both sides of it,
// and a meal to another place by its grip.
export function MealDay({ bands: saved, onKeep, onOpen }: MealDayProps): ReactElement {
  const { user } = useApp()
  const drag = useBandDrag({ bands: saved, dayStart: user.settings.dayStartHour * 60, onKeep, onTap: onOpen })
  const { bands } = drag
  const tops = bordersOf(bands)
  // the last border is the first one, a day later
  const timeOf = (border: number): number => bands[border]?.at ?? (bands[0]?.at ?? 0) + DAY_MINUTES
  const lifts = drag.meal ? ' lifts' : ''
  const pulls = drag.border === null ? '' : ' pulls'
  // in an order that dragging does not change, or the browser would let go of the one that is held
  const fixed = bands.map((band, index) => ({ ...band, index })).sort((a, b) => a.id.localeCompare(b.id))
  return (
    <div className={`mday${lifts}${pulls}`} style={{ height: tops.at(-1), transform: `translateY(${drag.shift}px)` }}>
      <div className="mday-sky">
        <i style={{ top: -(bands[0]?.at ?? 0) * PER_MINUTE, height: 2 * DAY_MINUTES * PER_MINUTE }} />
      </div>
      <DayRuler
        from={bands[0]?.at ?? 0}
        borders={tops.map((_, border) => timeOf(border))}
        held={drag.border === null ? null : timeOf(drag.border)}
      />
      {fixed.map(({ index, ...band }) => (
        <MealBlock
          key={band.id}
          band={band}
          isFirst={!index}
          isLifted={band.id === drag.meal}
          top={band.id === drag.meal ? drag.top : (tops[index] ?? 0)}
          onOpen={() => onOpen(band.id)}
          handle={bands.length > 1 ? drag.handle('meal', index) : null}
        />
      ))}
      {tops.map((top, border) => {
        // the end of the last meal is the start of the first
        const index = border % bands.length
        const at = timeOf(border)
        return (
          <MealBorder
            key={border}
            top={top}
            at={at}
            isHeld={index === drag.border}
            meal={bands[index]?.id ?? ''}
            handle={drag.handle('border', index)}
          />
        )
      })}
    </div>
  )
}
