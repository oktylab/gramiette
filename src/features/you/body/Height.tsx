import type { ReactElement } from 'react'
import { HeightField } from '@/components/body/HeightField'
import { heightText } from '@/components/body/heightText'
import { NumberFieldRow } from '@/features/you/NumberFieldRow'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'

const LEAST_CM = 100
const MOST_CM = 250

export function Height(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const isImperial = user.unitSystem === 'imperial'
  return (
    <NumberFieldRow
      id="height"
      title={t('you.height')}
      value={user.heightCm}
      min={LEAST_CM}
      max={MOST_CM}
      limits={[heightText(LEAST_CM, isImperial), heightText(MOST_CM, isImperial)]}
      onSave={(cm) => void save({ heightCm: cm === null ? null : Math.round(cm) })}
      field={(cm, type) => <HeightField label={t('you.height')} cm={cm} onChange={type} />}
    />
  )
}
