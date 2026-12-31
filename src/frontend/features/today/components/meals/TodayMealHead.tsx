import type { ReactElement } from 'react'
import { NutrientAmount } from '@/frontend/components/nutrients/NutrientAmount'
import { UiIcon, UiIconButton, UiMenu } from '@/frontend/components/ui'
import type { TodayMeal, TodayOpen } from '@/frontend/features/today/schemas/todayOpened'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { TODAY_LINE_LOOK, TODAY_MEAL_NAME_LOOK, TODAY_MEAL_NAME_LOOKS } from '@/frontend/features/today/config/today'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayMealHeadProps {
  date: string
  meal: TodayMeal
  onOpen: TodayOpen
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayMealHead({ date, meal, onOpen }: TodayMealHeadProps): ReactElement {
  const { t, fmt } = useApp()
  const { id, name, entries, subtotal } = meal
  const menu = [
    date < clockCalendar.localISO() && {
      icon: 'calendar',
      label: t('today.meal.copyTo'),
      onClick: () => onOpen({ is: 'copyMeal', meal }),
    },
    { icon: 'bowl', label: t('today.meal.save'), onClick: () => onOpen({ is: 'saveMeal', meal }) },
  ]
  return (
    <div className="flex min-h-56 flex-wrap items-center gap-x-12 px-edge group-data-carrying/carry:move-room">
      <div className={TODAY_LINE_LOOK}>
        {entries.length > 0 ? (
          <UiMenu
            items={menu}
            label={name}
            look="own"
            as={<button type="button" className={uiLooks(TODAY_MEAL_NAME_LOOK, TODAY_MEAL_NAME_LOOKS.full)} />}
          >
            <span>{name}</span>
            <UiIcon name="chevronDown" look="faint" />
          </UiMenu>
        ) : (
          <span className={uiLooks(TODAY_MEAL_NAME_LOOK, TODAY_MEAL_NAME_LOOKS.empty)}>{name}</span>
        )}
        {entries.length > 0 && (
          <span className="font-650 tabular-nums">
            <NutrientAmount eaten={subtotal} code="energy" show={fmt.energyNum} />
          </span>
        )}
      </div>
      <UiIconButton
        look="plus"
        icon="plus"
        label={t('today.add.aria', { meal: name })}
        onClick={() => foodAdding.open({ date, meal: id })}
      />
    </div>
  )
}
