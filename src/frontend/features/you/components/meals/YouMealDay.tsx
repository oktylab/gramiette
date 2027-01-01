import type { ReactElement } from 'react'
import { DAY_MINUTES } from '@/shared/config/system/units'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YOU_MEAL_DAY } from '@/frontend/features/you/config/youMeals'
import { useYouBandDrag } from '@/frontend/features/you/hooks/useYouBandDrag'
import { YouDayRuler } from './YouDayRuler'
import type { YouMealBand } from '@/frontend/features/you/utils/meals/youMealBand'
import { YouMealBlock } from './YouMealBlock'
import { YouMealBorder } from './YouMealBorder'
import { bandBordersOf } from '@/frontend/features/you/utils/meals/youPulled'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMealDayProps {
  bands: YouMealBand[]
  keep: (bands: YouMealBand[]) => unknown
  onOpen: (id: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMealDay({ bands: saved, keep, onOpen }: YouMealDayProps): ReactElement {
  const { user } = useApp()
  const drag = useYouBandDrag({ bands: saved, dayStart: user.settings.dayStartHour * 60, keep, onTap: onOpen })
  const { bands } = drag
  const { pxPerMinute } = YOU_MEAL_DAY
  const tops = bandBordersOf(bands)
  const timeOf = (border: number): number => bands[border]?.at ?? (bands[0]?.at ?? 0) + DAY_MINUTES
  const holds = drag.meal ? 'meal' : drag.border !== null && 'border'
  const fixed = bands.map((band, index) => ({ ...band, index })).sort((a, b) => a.id.localeCompare(b.id))
  return (
    <div
      data-meal-day
      data-holds={holds || undefined}
      className="group/day relative mt-14 transition-transform duration-med ease-soft [--times:calc(2.2rem+52px)] data-[holds=border]:transition-none"
      style={{ height: tops.at(-1), transform: `translateY(${drag.shift}px)` }}
    >
      <div className="absolute inset-y-0 inset-s-(--times) inset-e-0 overflow-hidden rounded-card">
        <i
          className="absolute inset-x-0 bg-[linear-gradient(var(--color-night)_18%,var(--color-noon)_50%,var(--color-noon)_58%,var(--color-night)_92%)] bg-size-[100%_50%]"
          style={{ top: -(bands[0]?.at ?? 0) * pxPerMinute, height: 2 * DAY_MINUTES * pxPerMinute }}
        />
      </div>
      <YouDayRuler
        from={bands[0]?.at ?? 0}
        borders={tops.map((_, border) => timeOf(border))}
        held={drag.border === null ? null : timeOf(drag.border)}
      />
      {fixed.map(({ index, ...band }) => (
        <YouMealBlock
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
        const index = border % bands.length
        const at = timeOf(border)
        return (
          <YouMealBorder
            key={border}
            top={top}
            at={at}
            dayFrom={bands[0]?.at ?? 0}
            isHeld={index === drag.border}
            meal={bands[index]?.id ?? ''}
            handle={drag.handle('border', index)}
          />
        )
      })}
    </div>
  )
}
