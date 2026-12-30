import type { ReactElement } from 'react'
import { MACRO_CODES } from '@/domain/macros'
import type { MacroTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import type { Eaten } from './eaten'
import { EatenAmount } from './EatenAmount'

interface PlateMacrosProps {
  /** nothing while it is still being read; its lines keep their place */
  eaten: Eaten | null
  targets: MacroTargets | null
}

// Three names in the colours of the ring, and how far each is.
export function PlateMacros({ eaten, targets }: PlateMacrosProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <span className="plate-macros">
      {MACRO_CODES.map((code) => {
        const goal = targets?.[code]
        return (
          <span key={code}>
            <span className={`plate-l ${code}`}>{t(`nutrient.${code}`)}</span>
            <span className="plate-v num">
              {eaten ? (
                <b>
                  <EatenAmount eaten={eaten} code={code} show={(value) => fmt.num(value, 0)} />
                </b>
              ) : (
                '\u00a0'
              )}{' '}
              {goal === undefined ? 'g' : t('today.ofGrams', { goal: fmt.num(goal, 0) })}
            </span>
          </span>
        )
      })}
    </span>
  )
}
