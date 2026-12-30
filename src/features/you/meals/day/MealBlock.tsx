import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { mealIcon } from '@/rules/meals/mealIcon'
import { heightOf } from './bandLayout'
import type { HandleProps } from './HandleProps'
import type { MealBand } from '@/features/you/meals/mealBands'

interface MealBlockProps {
  band: MealBand
  isFirst: boolean
  isLifted: boolean
  /** px */
  top: number
  onOpen: () => void
  /** null for the only one */
  handle: HandleProps | null
}

// A meal as long as its hours, with the grip that takes it to another place.
export function MealBlock({ band, isFirst, isLifted, top, onOpen, handle }: MealBlockProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { mealSlots, mealReminders } = user.settings
  const slot = mealSlots.find(({ id }) => id === band.id) ?? { name: '' }
  const reminder = mealReminders[band.id]
  const first = isFirst ? 'mday-m first' : 'mday-m'
  return (
    <div className={isLifted ? 'mday-m lifted' : first} style={{ top, height: heightOf(band) }}>
      <button type="button" className="mday-b" onClick={onOpen}>
        <img className="mday-i" src={`/foods/${mealIcon(slot)}.svg`} alt="" draggable={false} />
        <span className="mday-n">
          <span className="truncate">{slot.name}</span>
          {reminder?.enabled && (
            <span className="mday-r num">
              <Icon name="bell" />
              {fmt.time(`2026-01-01T${reminder.time}:00`)}
            </span>
          )}
        </span>
      </button>
      {handle && (
        <button type="button" className="mday-g" aria-label={t('you.meals.move', { name: slot.name })} {...handle} />
      )}
    </div>
  )
}
