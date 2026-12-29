import type { ReactElement } from 'react'
import { HeightField } from '@/components/body/HeightField'
import { heightText } from '@/components/body/heightText'
import { ASKED } from '@/config/body'
import { NumberFieldRow } from '@/features/you/NumberFieldRow'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'

const { least, most } = ASKED.heightCm

export function Height(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const isImperial = user.unitSystem === 'imperial'
  return (
    <NumberFieldRow
      id="height"
      title={t('you.height')}
      value={user.heightCm}
      min={least}
      max={most}
      limits={[heightText(least, isImperial), heightText(most, isImperial)]}
      onSave={(cm) => void save({ heightCm: cm === null ? null : Math.round(cm) })}
      field={(cm, type) => <HeightField label={t('you.height')} cm={cm} onChange={type} />}
    />
  )
}
