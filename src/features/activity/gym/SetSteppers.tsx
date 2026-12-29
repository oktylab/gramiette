'use client'
import type { ReactElement } from 'react'
import { Stepper } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { GymSet } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { lbToKg } from '@/domain/units'
import { useApp } from '@/page/app/useApp'

// The smallest pair of plates most gyms have.
const STEP = { kg: 2.5, lb: 5 }

interface SetSteppersProps {
  set: GymSet
  onChange: (set: GymSet) => void
}

export function SetSteppers({ set, onChange }: SetSteppersProps): ReactElement {
  const { t, fmt } = useApp()
  const { weightUnit } = fmt
  const toKg = (shown: number): number => (weightUnit === 'lb' ? lbToKg(shown) : shown)
  return (
    <div className="act-steps large" data-seen>
      <Stepper
        ariaLabel={t('act.gym.weight')}
        value={tenths(fmt.weightValue(set.kg))}
        step={STEP[weightUnit]}
        max={tenths(fmt.weightValue(ACTIVITY_LIMITS.kg))}
        unit={weightUnit}
        onChange={(shown) => onChange({ ...set, kg: toKg(shown ?? 0) })}
      />
      <Stepper
        ariaLabel={t('act.gym.count')}
        value={set.times}
        min={1}
        max={ACTIVITY_LIMITS.times}
        unit={t('act.gym.unit')}
        onChange={(times) => onChange({ ...set, times: Math.round(times ?? 0) })}
      />
    </div>
  )
}
