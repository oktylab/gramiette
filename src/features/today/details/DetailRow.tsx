import type { ReactElement } from 'react'
import { MACRO_COLOR } from '@/components/food/item/macros'
import { Bar } from '@/components/ui'
import { MACRO_CODES } from '@/domain/macros'
import type { NutrientCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from '@/features/today/overview/eaten'
import { EatenAmount } from '@/features/today/overview/EatenAmount'

interface DetailRowProps {
  code: NutrientCode
  eaten: Eaten
  goal: number | undefined
}

export function DetailRow({ code, eaten, goal }: DetailRowProps): ReactElement {
  const { t, fmt } = useApp()
  const macro = MACRO_CODES.find((other) => other === code)
  return (
    <div className="dd-r">
      <span>{t(`nutrient.${code}`)}</span>
      <span className="num">
        <EatenAmount eaten={eaten} code={code} show={(amount) => fmt.nutrient(code, amount)} />
        {goal ? <small> {t('today.of', { goal: fmt.nutrient(code, goal) })}</small> : null}
      </span>
      {!!goal && <Bar size="thin" value={eaten.totals[code] ?? 0} max={goal} color={macro && MACRO_COLOR[macro]} />}
    </div>
  )
}
