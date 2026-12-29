import type { ReactElement } from 'react'
import { NumberField } from '@/components/ui'
import { ASKED } from '@/config/body'
import { NumberFieldRow } from '@/features/you/setting/NumberFieldRow'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'

export function BirthYear(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const year = new Date().getFullYear()
  const [min, max] = [year - ASKED.age.most, year - ASKED.age.least]
  return (
    <NumberFieldRow
      id="birthYear"
      title={t('you.birthYear')}
      value={user.birthYear}
      min={min}
      max={max}
      limits={[String(min), String(max)]}
      onSave={(birthYear) => void save({ birthYear })}
      field={(value, type) => <NumberField label={t('you.birthYear')} placeholder="" value={value} onChange={type} />}
    />
  )
}
