'use client'
import type { ReactElement } from 'react'
import { AmountStepper } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { MOST_ML, SHOT_ML, STEP_ML } from './DrinkAmount.const'

interface DrinkAmountProps {
  ml: number | null
  /** in ml, the smallest first */
  sizes: number[]
  onChange: (ml: number | null) => void
}

export function DrinkAmount({ ml, sizes: [smallest = 0, ...larger], onChange }: DrinkAmountProps): ReactElement {
  const { t, fmt } = useApp()
  const stepMl = smallest <= SHOT_ML ? STEP_ML.shot : STEP_ML.glass
  return (
    <div className="grid gap-3">
      <AmountStepper
        value={ml === null ? null : fmt.fromMl(ml)}
        onChange={(typed) => onChange(typed === null ? null : Math.round(fmt.toMl(typed)))}
        step={fmt.volumeUnit === 'ml' ? stepMl : 1}
        lines={fmt.volumeUnit === 'ml' ? { step: 10, ten: 10 } : { step: 0.25, ten: 4 }}
        max={fmt.fromMl(MOST_ML)}
        ariaLabel={t('food.amount')}
        unit={fmt.volumeUnit}
      />
      <div className="chips famt-c" role="group" aria-label={t('food.amounts')}>
        {[smallest, ...larger].map((size) => (
          <button
            key={size}
            type="button"
            className={size === ml ? 'chip on' : 'chip'}
            aria-pressed={size === ml}
            onClick={() => onChange(size)}
          >
            {fmt.volume(size)}
          </button>
        ))}
      </div>
    </div>
  )
}
