import type { ReactElement } from 'react'
import { Section, SwitchRow } from '@/components/ui'
import { ALLERGENS } from '@/domain/allergens'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'
import { cap } from '@/page/format/cap'

export function AllergensPage(): ReactElement {
  const { t, user } = useApp()
  const save = usePrefs()
  const chosen = user.settings.allergens
  return (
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
  )
}
