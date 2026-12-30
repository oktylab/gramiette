import type { ComponentProps, ReactElement } from 'react'
import { Icon, Menu } from '@/components/ui'
import { DRINKS_SLOT } from '@/domain/entries'
import { useApp } from '@/page/app/useApp'
import { mealName } from '@/page/format/mealName'
import type { Where } from './entry'

interface MealMenuProps {
  at: Where
  onChange: (at: Where) => void
  className: string
  more?: ComponentProps<typeof Menu>['items']
}

export function MealMenu({ at, onChange, className, more = [] }: MealMenuProps): ReactElement {
  const { t, user } = useApp()
  const { mealSlots } = user.settings
  const meals = at.meal === DRINKS_SLOT ? [...mealSlots, { id: DRINKS_SLOT, name: t('food.drinks') }] : mealSlots
  const choices = meals.map(({ id, name }) => ({
    label: name,
    checked: id === at.meal,
    onClick: () => onChange({ ...at, meal: id }),
  }))
  return (
    <Menu label={t('food.meal')} className={className} items={[...choices, ...more]}>
      <span className="truncate">{mealName(user, at.meal, t)}</span>
      <Icon name="chevronDown" />
    </Menu>
  )
}
