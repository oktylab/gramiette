import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { RESTING_KCAL } from '@/config/body'
import { NumberFieldRow } from '@/features/you/setting/NumberFieldRow'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'

// Measured in a lab. Stored in kcal, typed in the person's unit.
export function RestingEnergy(): ReactElement {
  const { t, fmt, user } = useApp()
  const save = usePrefs()
  return (
    <NumberFieldRow
      id="restingKcal"
      title={t('you.restingKcal')}
      optional
      value={user.measuredRestingKcal}
      min={RESTING_KCAL.least}
      max={RESTING_KCAL.most}
      limits={[fmt.energy(RESTING_KCAL.least), fmt.energy(RESTING_KCAL.most)]}
      onSave={(kcal) => void save({ measuredRestingKcal: kcal === null ? null : Math.round(kcal) })}
      field={(kcal, type) => (
        <NumberField
          label={t('you.restingKcal')}
          unit={fmt.energyUnit}
          value={kcal === null ? null : Math.round(fmt.energyValue(kcal))}
          onChange={(typed) => type(typed === null ? null : typed / fmt.energyValue(1))}
        />
      )}
    />
  )
}
