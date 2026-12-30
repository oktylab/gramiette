import type { ReactElement } from 'react'
import { Item, Row, Section, SelectRow, Switch } from '@/components/ui'
import { APP_SETTINGS } from '@/config/settings/app'
import { weekdaysFrom } from '@/domain/days'
import { LOCALES } from '@/i18n'
import { isLocale } from '@/i18n/locales'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'
import { dayName } from '@/page/format/days'

const UNITS = ['metric', 'imperial'] as const

const ENERGY_UNITS = [
  { value: 'kcal', label: 'kcal' },
  { value: 'kj', label: 'kJ' },
] as const

const DAY_STARTS = [0, 1, 2, 3, 4, 5, 6]

export function LanguageAndUnits(): ReactElement {
  const { t, fmt, user } = useApp()
  const save = usePrefs()
  const { dayStartHour, weekStart } = user.settings
  return (
    <Section>
      <Item id="showCalories">
        <Row title={t('you.showCalories')}>
          <Switch
            checked={user.settings.showCalories}
            label={t('you.showCalories')}
            onChange={(showCalories) => void save({ settings: { showCalories } })}
          />
        </Row>
      </Item>
      <Item id="language">
        <SelectRow
          title={t('you.language')}
          value={isLocale(user.locale) ? user.locale : 'en'}
          options={LOCALES.map(({ id, name }) => ({ value: id, label: name }))}
          onChange={(locale) => void save({ locale })}
        />
      </Item>
      <Item id="units">
        <SelectRow
          title={t('you.units')}
          value={user.unitSystem}
          options={UNITS.map((value) => ({ value, label: t(`you.units.${value}`) }))}
          onChange={(unitSystem) => void save({ unitSystem })}
        />
      </Item>
      <Item id="energyUnit">
        <SelectRow
          title={t('you.energyUnit')}
          value={user.energyUnit}
          options={[...ENERGY_UNITS]}
          onChange={(energyUnit) => void save({ energyUnit })}
        />
      </Item>
      <Item id="dayStart">
        <SelectRow
          title={t('you.dayStart')}
          value={dayStartHour}
          options={DAY_STARTS.map((hour) => ({
            value: hour,
            label: hour ? fmt.time(`2026-01-01T0${hour}:00:00`) : t('you.dayStart.midnight'),
          }))}
          onChange={(hour) => void save({ settings: { dayStartHour: hour } })}
        />
      </Item>
      <Item id="weekStart">
        <SelectRow
          title={t('you.weekStart')}
          value={weekStart}
          options={APP_SETTINGS.specs.weekStart.options.map((value) => ({
            value,
            label: cap(dayName(fmt, weekdaysFrom(value)[0] ?? 0, 'long')),
          }))}
          onChange={(value) => void save({ settings: { weekStart: value } })}
        />
      </Item>
    </Section>
  )
}
