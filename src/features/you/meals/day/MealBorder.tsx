import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { clockOf } from '@/rules/days/clock'
import type { HandleProps } from './HandleProps'

interface MealBorderProps {
  /** px */
  top: number
  /** minutes since midnight of the first day */
  at: number
  isHeld: boolean
  /** the id of the one that begins there */
  meal: string
  handle: HandleProps
}

// Where one meal goes over into the next, with its time.
export function MealBorder({ top, at, isHeld, meal, handle }: MealBorderProps): ReactElement {
  const { t, fmt, user } = useApp()
  const said = fmt.time(`2026-01-01T${clockOf(at)}:00`)
  const name = user.settings.mealSlots.find(({ id }) => id === meal)?.name ?? ''
  return (
    <div className={isHeld ? 'mday-e held' : 'mday-e'} style={{ top }} {...handle}>
      <span
        className="mday-t num"
        role="slider"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label={t('you.meals.startOf', { name })}
        aria-valuenow={at}
        aria-valuetext={said}
      >
        {said}
      </span>
      <b />
      <i />
    </div>
  )
}
