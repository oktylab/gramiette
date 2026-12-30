import type { ReactElement } from 'react'
import { Icon, Menu } from '@/components/ui'
import { addFood } from '@/page/app/add/addFood'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { EatenAmount } from '@/features/today/overview/EatenAmount'
import type { Meal, Open } from '@/features/today/opened'

interface MealHeadProps {
  date: string
  meal: Meal
  onOpen: Open
}

export function MealHead({ date, meal, onOpen }: MealHeadProps): ReactElement {
  const { t, fmt } = useApp()
  const { id, name, entries, subtotal } = meal
  const menu = [
    date < localISO() && {
      icon: 'calendar',
      label: t('today.meal.copyTo'),
      onClick: () => onOpen({ is: 'copyMeal', meal }),
    },
    { icon: 'bowl', label: t('today.meal.save'), onClick: () => onOpen({ is: 'saveMeal', meal }) },
  ]
  return (
    <div className={entries.length ? 'meal-h' : 'meal-h none'}>
      <div className="meal-m">
        {entries.length > 0 ? (
          <Menu items={menu} label={name} className="meal-n">
            <span>{name}</span>
            <Icon name="chevronDown" />
          </Menu>
        ) : (
          <span className="meal-n">{name}</span>
        )}
        {entries.length > 0 && (
          <span className="meal-v num">
            <EatenAmount eaten={subtotal} code="energy" show={fmt.energyNum} />
          </span>
        )}
      </div>
      <button
        type="button"
        className="iconbtn plus"
        onClick={() => addFood.open({ date, meal: id })}
        aria-label={t('today.add.aria', { meal: name })}
      >
        <Icon name="plus" />
      </button>
    </div>
  )
}
