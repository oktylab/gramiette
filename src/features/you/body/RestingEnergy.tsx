import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { RESTING_KCAL } from '@/config/body'
import { TypedRow } from '@/features/you/setting/TypedRow'
import { useWithin } from '@/features/you/setting/useWithin'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

// Measured in a lab. Stored in kcal, typed in the person's unit.
export function RestingEnergy(): ReactElement {
  const { t, fmt, user } = useApp()
  const save = usePrefs()
  const { least: min, most: max } = RESTING_KCAL
  const kept = user.measuredRestingKcal
  return (
    <TypedRow
      id="restingKcal"
      title={t('you.restingKcal')}
      text={kept === null ? null : fmt.energy(kept)}
      value={kept}
      problemOf={useWithin({ min, max, words: [fmt.energy(min), fmt.energy(max)], isOptional: true })}
      onSave={(kcal) => void save({ measuredRestingKcal: kcal === null ? null : Math.round(kcal) })}
      field={(kcal, type) => (
        <NumberField
          autoFocus
          look="large"
          label={t('you.restingKcal')}
          unit={fmt.energyUnit}
          value={kcal === null ? null : Math.round(fmt.energyValue(kcal))}
          onChange={(typed) => type(typed === null ? null : typed / fmt.energyValue(1))}
        />
      )}
    />
  )
}
