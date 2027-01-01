import type { ReactElement } from 'react'
import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import { UiIcon, UiMenu } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { formatMealName } from '@/frontend/utils/format/formatMealName'
import type { UiMenuItem } from '@/frontend/utils/ui/uiParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodMealMenuProps {
  at: FoodWhere
  onChange: (at: FoodWhere) => void
  look: 'value' | 'title'
  more?: UiMenuItem[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodMealMenu({ at, onChange, look, more = [] }: FoodMealMenuProps): ReactElement {
  const { t, user } = useApp()
  const { mealSlots } = user.settings
  const meals = at.meal === DRINKS_SLOT ? [...mealSlots, { id: DRINKS_SLOT, name: t('food.drinks') }] : mealSlots
  const choices = meals.map(({ id, name }) => ({
    label: name,
    checked: id === at.meal,
    onClick: () => onChange({ ...at, meal: id }),
  }))
  return (
    <UiMenu label={t('food.meal')} look={look} items={[...choices, ...more]}>
      <span className="-me-cut truncate pe-cut">{formatMealName(user, at.meal, t)}</span>
      <UiIcon look={look === 'value' ? 'quiet' : 'plain'} name="chevronDown" />
    </UiMenu>
  )
}
