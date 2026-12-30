import type { ReactElement } from 'react'
import type { Eaten } from '@/components/nutrients/eaten'
import { EatenAmount } from '@/components/nutrients/EatenAmount'
import { MACRO_COLOR } from '@/components/nutrients/macros'
import { Bar } from '@/components/ui'
import { MACRO_CODES, type NutrientCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'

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
