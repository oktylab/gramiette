import type { ReactElement } from 'react'
import { Item, SelectRow } from '@/components/ui'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

const THEMES = ['system', 'light', 'dark'] as const

export function ThemeRow(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  return (
    <Item id="theme">
      <SelectRow
        title={t('you.theme')}
        value={user.theme}
        options={THEMES.map((value) => ({ value, label: t(`you.theme.${value}`) }))}
        onChange={(theme) => void save({ theme })}
      />
    </Item>
  )
}
