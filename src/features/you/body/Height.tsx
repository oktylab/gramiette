import type { ReactElement } from 'react'
import { HeightField } from '@/components/body/HeightField'
import { heightText } from '@/components/body/heightText'
import { TypedRow } from '@/features/you/setting/TypedRow'
import { useWithin } from '@/features/you/setting/useWithin'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { least, most } from './Height.const'

export function Height(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const text = (cm: number): string => heightText(cm, user.unitSystem === 'imperial')
  return (
    <TypedRow
      id="height"
      title={t('you.height')}
      text={user.heightCm === null ? null : text(user.heightCm)}
      value={user.heightCm}
      problemOf={useWithin({ min: least, max: most, words: [text(least), text(most)] })}
      onSave={(cm) => void save({ heightCm: cm === null ? null : Math.round(cm) })}
      field={(cm, type) => <HeightField look="large" label={t('you.height')} cm={cm} onChange={type} />}
    />
  )
}
