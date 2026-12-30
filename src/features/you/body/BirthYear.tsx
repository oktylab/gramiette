import type { ReactElement } from 'react'
import { NumberField, Ruler } from '@/components/ui'
import { ASKED } from '@/config/body'
import { TypedRow } from '@/features/you/setting/TypedRow'
import { useWithin } from '@/features/you/setting/useWithin'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { USUAL_AGE } from './BirthYear.const'

export function BirthYear(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const year = new Date().getFullYear()
  const [min, max] = [year - ASKED.age.most, year - ASKED.age.least]
  const title = t('you.birthYear')
  return (
    <TypedRow
      id="birthYear"
      title={title}
      text={user.birthYear === null ? null : String(user.birthYear)}
      value={user.birthYear}
      problemOf={useWithin({ min, max, words: [String(min), String(max)] })}
      onSave={(birthYear) => void save({ birthYear })}
      field={(value, type) => (
        <div className="amt">
          <NumberField look="large" label={title} placeholder="" value={value} onChange={type} />
          <Ruler value={value ?? year - USUAL_AGE} min={min} max={max} step={1} show={String} onChange={type} />
        </div>
      )}
    />
  )
}
