import type { ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { uiEmoji } from '@/frontend/utils/ui/uiEmoji'
import { useApp } from '@/frontend/hooks/app/useApp'
import { youMealIcon } from '@/frontend/features/you/utils/meals/youMealIcon'
import type { YouMealBand } from '@/frontend/features/you/utils/meals/youMealBand'
import { type YouHandleProps, heightOf } from '@/frontend/features/you/utils/meals/youPulled'
import {
  YOU_MEAL_BLOCK_LOOKS,
  YOU_MEAL_NAME_LOOK,
  YOU_MEAL_HANDLE_LOOK,
} from '@/frontend/features/you/config/youMealLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouMealBlockProps {
  band: YouMealBand
  isFirst: boolean
  isLifted: boolean
  top: number
  onOpen: () => void
  handle: YouHandleProps | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouMealBlock({ band, isFirst, isLifted, top, onOpen, handle }: YouMealBlockProps): ReactElement {
  const { t, fmt, user } = useApp()
  const { mealSlots, mealReminders } = user.settings
  const slot = mealSlots.find(({ id }) => id === band.id) ?? { name: '' }
  const reminder = mealReminders[band.id]
  const resting = isFirst ? 'first' : 'next'
  const place = isLifted ? 'lifted' : resting
  return (
    <div className={YOU_MEAL_BLOCK_LOOKS[place]} style={{ top, height: heightOf(band) }}>
      <button type="button" className={YOU_MEAL_NAME_LOOK} onClick={onOpen}>
        <img className="-my-4 size-28 flex-none" src={uiEmoji(youMealIcon(slot))} alt="" draggable={false} />
        <span className="grid min-w-0">
          <span className="-me-cut truncate pe-cut">{slot.name}</span>
          {reminder?.enabled && (
            <span className="inline-flex items-center gap-5 text-14 font-450 text-label-2 tabular-nums [--icon:16px]">
              <UiIcon name="bell" />
              {fmt.clock(reminder.time)}
            </span>
          )}
        </span>
      </button>
      {handle && (
        <button
          type="button"
          className={YOU_MEAL_HANDLE_LOOK}
          aria-label={t('you.meals.move', { name: slot.name })}
          {...handle}
        />
      )}
    </div>
  )
}
