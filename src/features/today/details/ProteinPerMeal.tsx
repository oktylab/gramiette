import type { ReactElement } from 'react'
import { MACRO_COLOR } from '@/components/food/item/macros'
import { Bar } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { EatenAmount } from '@/features/today/overview/EatenAmount'
import type { Meal } from '@/features/today/opened'

// The fullest meal is the measure.
export function ProteinPerMeal({ meals }: { meals: Meal[] }): ReactElement | null {
  const { t, fmt } = useApp()
  const rows = meals
    .map(({ id, name, subtotal }) => ({ id, name, subtotal, grams: subtotal.totals.protein ?? 0 }))
    .filter(({ grams }) => grams > 0)
  if (rows.length < 2) return null
  const most = Math.max(1, ...rows.map(({ grams }) => grams))
  return (
    <>
      <h3 className="dd-h">{t('today.details.protein')}</h3>
      <div className="dd">
        {rows.map(({ id, name, subtotal, grams }) => (
          <div key={id} className="dd-r">
            <span>{name}</span>
            <span className="num">
              <EatenAmount eaten={subtotal} code="protein" show={(value) => fmt.nutrient('protein', value)} />
            </span>
            <Bar size="thin" value={grams} max={most} color={MACRO_COLOR.protein} />
          </div>
        ))}
      </div>
    </>
  )
}
