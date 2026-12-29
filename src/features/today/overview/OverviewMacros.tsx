import type { ReactElement } from 'react'
import { MACROS } from '@/components/food/item/macros'
import { Bar } from '@/components/ui'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './eaten'
import { EatenAmount } from './EatenAmount'

interface OverviewMacrosProps {
  eaten: Eaten
  targets: MacroTargets | null
}

export function OverviewMacros({ eaten, targets }: OverviewMacrosProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <span className="ov-macros">
      {MACROS.map(({ code, color }) => {
        const grams = eaten.totals[code] ?? 0
        const goal = targets?.[code]
        return (
          <span key={code}>
            <span className="ov-l">{t(`nutrient.${code}`)}</span>
            <b className="num">
              <EatenAmount eaten={eaten} code={code} show={(value) => fmt.num(value, 0)} />
              <small> g</small>
            </b>
            {goal !== undefined && (
              <>
                <Bar value={grams} max={goal} color={color} />
                <span className="ov-g num">{t('today.of', { goal: fmt.num(goal, 0) })}</span>
              </>
            )}
          </span>
        )
      })}
    </span>
  )
}
