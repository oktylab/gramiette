import type { ReactElement } from 'react'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Section } from '@/components/ui'
import { ALLERGENS } from '@/domain/allergens'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useApp } from '@/page/app/useApp'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { cap } from '@/page/format/cap'

// The 14 a label must name: a food that has a chosen one says so.
export function AllergensPage(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const chosen = user.settings.allergens
  return (
    <SettingsPage id="allergens">
      <Section>
        {ALLERGENS.map((allergen) => (
          <SwitchRow
            key={allergen}
            title={cap(t(`allergen.${allergen}`))}
            checked={chosen.includes(allergen)}
            onChange={(on) => {
              const others = chosen.filter((one) => one !== allergen)
              void save({ settings: { allergens: on ? [...others, allergen] : others } })
            }}
          />
        ))}
      </Section>
    </SettingsPage>
  )
}
