import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { SelectRow } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { CHOICES } from './CalculateAs.const'

// Two facts in one choice: whose equations count matters only for who is neither.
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
