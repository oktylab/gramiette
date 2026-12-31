import type { ReactElement } from 'react'
import { BodyPastDayPill } from '@/frontend/components/body/BodyPastDayPill'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { FoodMealMenu } from './FoodMealMenu'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodWherePillsProps {
  at: FoodWhere
  onChange: (at: FoodWhere) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodWherePills({ at, onChange }: FoodWherePillsProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="flex min-w-0 flex-wrap gap-8">
      <FoodMealMenu at={at} onChange={onChange} look="value" />
      <BodyPastDayPill day={at.date} label={t('food.day')} onChange={(date) => onChange({ ...at, date })} />
    </div>
  )
}
