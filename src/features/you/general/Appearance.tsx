import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Section, SelectRow, Switch } from '@/components/ui'
import { SegRow } from '@/features/you/setting/SegRow'
import { changeDisplay, display } from '@/page/app/look/display'
import { followsSystemText, TEXT_ORDER } from '@/page/app/look/textSize'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useStoredValue } from '@/page/storage/useStoredValue'
import { AccentChips } from './AccentChips'
import { MOTIONS, THEMES } from './Appearance.const'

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
      <Item id="showCalories">
        <Row title={t('you.showCalories')}>
          <Switch
            checked={user.settings.showCalories}
            label={t('you.showCalories')}
            onChange={(showCalories) => void save({ settings: { showCalories } })}
          />
        </Row>
      </Item>
    </Section>
  )
}
