'use client'
import type { ReactElement } from 'react'
import { MACROS } from '@/components/food/item/macros'
import { Icon } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import { useApp } from '@/page/app/useApp'

interface NewTargetsProps {
  now: number | undefined
  next: number
  proposed: ReadyEnergy['proposed']
}

export function NewTargets({ now, next, proposed }: NewTargetsProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <div className="decision-to">
      <span className="num">
        {now !== undefined && (
          <>
            <span className="muted">{fmt.energyNum(now)}</span> <Icon name="arrowRight" />{' '}
          </>
        )}
        {fmt.energyNum(next)}
        <small> {fmt.energyUnit}</small>
      </span>
      <span className="decision-m">
        {MACROS.map(({ code, color }) => {
          const grams = proposed[code]
          if (grams === undefined) return null
          return (
            <span key={code}>
              <i style={{ background: color }} />
              {t(`nutrient.${code}`)} <b className="num">{fmt.num(grams, 0)}</b>
            </span>
          )
        })}
      </span>
    </div>
  )
}
