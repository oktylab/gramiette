import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Section, SelectRow } from '@/components/ui'
import { SegRow } from '@/features/you/SegRow'
import { changeDisplay, display } from '@/page/app/display'
import { followsSystemText, TEXT_ORDER } from '@/page/app/textSize'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/usePrefs'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { AccentChips } from './AccentChips'

const THEMES = ['system', 'light', 'dark'] as const
const MOTIONS = ['system', 'less'] as const

export function Appearance(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const { text, motion } = useStoredValue(display)
  const usual = followsSystemText() ? 'phone' : 'default'
  return (
    <Section>
      <SegRow
        id="theme"
        title={t('you.theme')}
        value={user.theme}
        options={THEMES.map((value) => ({ value, label: t(`you.theme.${value}`) }))}
        onChange={(theme) => void save({ theme })}
      />
      <AccentChips />
      <Item id="text">
        <SelectRow
          title={t('you.text')}
          value={text}
          options={TEXT_ORDER.map((value) => ({
            value,
            label: t(`you.text.${value === 'default' ? usual : value}`),
          }))}
          onChange={(chosen) => changeDisplay({ text: chosen })}
        />
      </Item>
      <SegRow
        id="motion"
        title={t('you.motion')}
        value={motion}
        options={MOTIONS.map((value) => ({ value, label: t(`you.motion.${value}`) }))}
        onChange={(chosen) => changeDisplay({ motion: chosen })}
      />
    </Section>
  )
}
