import type { ReactElement } from 'react'
import { DAY_MINUTES } from '@/shared/config/system/units'
import { clockOf } from '@/shared/utils/clock'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { YouHandleProps } from '@/frontend/features/you/utils/meals/youPulled'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMealBorderProps {
  top: number
  at: number
  dayFrom: number
  isHeld: boolean
  meal: string
  handle: YouHandleProps
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMealBorder({ top, at, dayFrom, isHeld, meal, handle }: YouMealBorderProps): ReactElement {
  const { t, fmt, user } = useApp()
  const said = fmt.clock(clockOf(at))
  const name = user.settings.mealSlots.find(({ id }) => id === meal)?.name ?? ''
  return (
    <div
      data-pulled={isHeld || undefined}
      className="group/border pointer-events-none absolute inset-s-0 z-1 -mt-16 flex h-32 w-[calc(50%+var(--times)/2+40px)] cursor-ns-resize touch-none items-center transition-[top] duration-med ease-soft group-data-[holds=border]/day:transition-none data-pulled:z-2"
      style={{ top }}
      {...handle}
    >
      <span
        className="pointer-events-auto z-1 -ms-8 rounded-pill bg-page px-8 py-3 text-[min(0.9375rem,24px)] font-550 whitespace-nowrap text-label tabular-nums group-data-pulled/border:bg-label group-data-pulled/border:font-650 group-data-pulled/border:text-page after:absolute after:inset-s-0 after:top-0 after:h-32 after:w-(--times)"
        role="slider"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={t('you.meals.startOf', { name })}
        aria-valuemin={dayFrom}
        aria-valuemax={dayFrom + DAY_MINUTES}
        aria-valuenow={at}
        aria-valuetext={said}
      >
        {said}
      </span>
      <b className="pointer-events-auto absolute inset-s-[calc(var(--times)-27px)] h-2 w-21 rounded-pill bg-label group-data-pulled/border:h-4 group-data-pulled/border:bg-accent-line" />
      <i className="pointer-events-auto ms-auto me-22 h-5 w-36 rounded-pill bg-label-3 ring-3 ring-page group-data-pulled/border:bg-accent-line group-data-[holds=meal]/day:opacity-0 after:absolute after:inset-e-0 after:top-0 after:h-32 after:w-80" />
    </div>
  )
}
