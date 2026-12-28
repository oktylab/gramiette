import type { ReactElement } from 'react'
import { Bar } from '@/components/ui'
import type { NutrientCode } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './eaten'
import { EatenAmount } from './EatenAmount'
import { MACRO_COLOR, MACROS } from './macros'

interface Props {
  code: NutrientCode
  eaten: Eaten
  goal: number | undefined
}

export function DetailRow({ code, eaten, goal }: Props): ReactElement {
  const { t, fmt } = useApp()
  const macro = MACROS.find((other) => other === code)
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
