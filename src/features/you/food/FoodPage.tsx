import { type ReactElement, useMemo } from 'react'
import { Item } from '@/components/settings/Item'
import { Flag, Icon, Row, Section, SelectRow } from '@/components/ui'
import { sourcesOn } from '@/config/foodSources'
import { APP_SETTINGS } from '@/config/settings/app'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { countriesIn } from './countriesIn'
import { GlassRow } from './GlassRow'

// Where the search looks, what it warns about, whose vitamin values count, how large a glass is.
export function FoodPage(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const { foodSources, offCountry, allergens, nutrientSystem } = user.settings
  const countries = useMemo(() => countriesIn(user.locale), [user.locale])
  return (
    <SettingsPage id="food">
      <Section>
        <Item id="sources">
          <Row title={t('you.sources')} value={sourcesOn(foodSources).length} chevron href="/settings/sources" />
        </Item>
        <Item id="country">
          <SelectRow
            title={t('you.country')}
            searchPlaceholder={t('you.country.search')}
            value={offCountry ?? ''}
            options={[
              { value: '', label: t('you.country.all'), sign: <Icon name="globe" className="flag" /> },
              ...countries.map((country) => ({ ...country, sign: <Flag country={country.value} /> })),
            ]}
            onChange={(code) => void save({ settings: { offCountry: code || null } })}
          />
        </Item>
        <Item id="allergens">
          <Row
            title={t('you.allergens')}
            value={allergens.length || t('you.allergens.none')}
            chevron
            href="/settings/allergens"
          />
        </Item>
        <Item id="nutrientSystem">
          <SelectRow
            title={t('you.nutrientSystem')}
            value={nutrientSystem}
            options={APP_SETTINGS.specs.nutrientSystem.options.map((value) => ({
              value,
              label: t(`you.nutrientSystem.${value}`),
            }))}
            onChange={(system) => void save({ settings: { nutrientSystem: system } })}
          />
        </Item>
        <GlassRow id="glassSmall" />
        <GlassRow id="glassLarge" />
      </Section>
    </SettingsPage>
  )
}
