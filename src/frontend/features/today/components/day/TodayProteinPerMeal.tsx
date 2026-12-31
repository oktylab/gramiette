import type { ReactElement } from 'react'
import { UI_SHEET_TITLE_LOOK } from '@/frontend/config/ui/uiSheetLooks'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { TodayMeal } from '@/frontend/features/today/schemas/todayOpened'
import { TodayDetailRow } from './TodayDetailRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface TodayProteinPerMealProps {
  meals: TodayMeal[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TodayProteinPerMeal({ meals }: TodayProteinPerMealProps): ReactElement | null {
  const { t } = useApp()
  const proteinOf = ({ subtotal }: TodayMeal): number => subtotal.totals.protein ?? 0
  const rows = meals.filter((meal) => proteinOf(meal) > 0)
  if (rows.length < 2) return null
  const most = Math.max(1, ...rows.map(proteinOf))
  return (
    <>
      <h3 className={uiLooks('mt-24 mb-4', UI_SHEET_TITLE_LOOK)}>{t('today.details.protein')}</h3>
      <div>
        {rows.map(({ id, name, subtotal }) => (
          <TodayDetailRow key={id} name={name} code="protein" eaten={subtotal} most={most} />
        ))}
      </div>
    </>
  )
}
