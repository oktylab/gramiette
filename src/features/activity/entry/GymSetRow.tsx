import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { GymSet } from '@/domain/activity'
import { tenths } from '@/domain/numbers'
import { lbToKg } from '@/domain/units'
import { useApp } from '@/page/app/useApp'
import { whole } from './lists'

interface GymSetRowProps {
  /** the exercise and which set of it */
  name: string
  set: GymSet
  onChange: (set: GymSet) => void
}

export function GymSetRow({ name, set, onChange }: GymSetRowProps): ReactElement {
  const { t, fmt } = useApp()
  const toKg = (shown: number | null): number => (fmt.weightUnit === 'lb' ? lbToKg(shown ?? 0) : (shown ?? 0))
  return (
    <div className="lrow">
      <span className="lrow-m">{name}</span>
      <span className="flex gap-2 numf-pair">
        <NumberField
          label={`${name}, ${t('act.gym.weight')}`}
          value={tenths(fmt.weightValue(set.kg))}
          max={tenths(fmt.weightValue(ACTIVITY_LIMITS.kg))}
          unit={fmt.weightUnit}
          onChange={(shown) => onChange({ ...set, kg: toKg(shown) })}
        />
        <NumberField
          label={`${name}, ${t('act.gym.count')}`}
          value={set.times}
          max={ACTIVITY_LIMITS.times}
          unit="×"
          onChange={(times) => onChange({ ...set, times: Math.max(1, whole(times)) })}
        />
      </span>
    </div>
  )
}
