import type { ReactElement } from 'react'
import { overviewOf } from '@/config/overviewLayout'
import { MACRO_CODES } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './eaten'
import { EatenAmount } from './EatenAmount'
import { targetOf } from './targetOf'

interface OverviewExtrasProps {
  eaten: Eaten
  targets: MacroTargets | null
}

// What the person chose to see beside the three macros.
export function OverviewExtras({ eaten, targets }: OverviewExtrasProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  // fat can be chosen here, and is one of the three
  const codes = overviewOf(user.settings.overview).tiles.filter((code) => !MACRO_CODES.some((macro) => macro === code))
  if (!codes.length) return null
  return (
    <span className="ov-extra">
      {codes.map((code) => {
        const goal = targetOf(targets, code)
        const ofGoal = (v: string): string => (goal ? t('today.vOf', { v, goal: fmt.nutrient(code, goal) }) : v)
        return (
          <span key={code}>
            <span className="ov-l">{t(`nutrient.${code}`)}</span>
            <span className="num">
              <EatenAmount eaten={eaten} code={code} show={(amount) => fmt.nutrient(code, amount)} within={ofGoal} />
            </span>
          </span>
        )
      })}
    </span>
  )
}
