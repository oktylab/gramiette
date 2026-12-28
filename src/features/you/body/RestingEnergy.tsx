import type { ReactElement } from 'react'
import { NumField } from '@/components/ui'
import { NumberFieldRow } from '@/features/you/NumberFieldRow'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'

const LEAST_KCAL = 600
const MOST_KCAL = 5000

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
      min={LEAST_KCAL}
      max={MOST_KCAL}
      limits={[fmt.energy(LEAST_KCAL), fmt.energy(MOST_KCAL)]}
      onSave={(kcal) => void save({ measuredRestingKcal: kcal === null ? null : Math.round(kcal) })}
      field={(kcal, type) => (
        <NumField
          label={t('you.restingKcal')}
          digits={5}
          unit={fmt.energyUnit}
          value={kcal === null ? null : Math.round(fmt.energyValue(kcal))}
          onChange={(typed) => type(typed === null ? null : typed / fmt.energyValue(1))}
        />
      )}
    />
  )
}
