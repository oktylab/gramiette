import type { ReactElement } from 'react'
import { Item, SelectRow } from '@/components/ui'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

const CHOICES = [
  { id: 'male', sex: 'male', calcAs: null },
  { id: 'female', sex: 'female', calcAs: null },
  { id: 'other', sex: 'other', calcAs: null },
  { id: 'otherMale', sex: 'other', calcAs: 'male' },
  { id: 'otherFemale', sex: 'other', calcAs: 'female' },
] as const

export function CalculateAs(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const calcAs = user.sex === 'other' ? user.calcAs : null
  const chosen = CHOICES.find((choice) => choice.sex === user.sex && choice.calcAs === calcAs)

  function choose(id: string): void {
    const choice = CHOICES.find((one) => one.id === id)
    if (choice) void save({ sex: choice.sex, calcAs: choice.calcAs })
  }

  return (
    <Item id="sex">
      <SelectRow<string>
        title={t('you.sex')}
        value={chosen?.id ?? ''}
        none={t('you.none')}
        options={CHOICES.map(({ id }) => ({ value: id, label: t(`you.sex.${id}`) }))}
        onChange={choose}
      />
    </Item>
  )
}
