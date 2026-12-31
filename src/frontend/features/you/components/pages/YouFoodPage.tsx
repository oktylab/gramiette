import { type ReactElement, useMemo } from 'react'
import { UiFlag, UiIcon, UiSection, UiSelectRow, UiRowBox } from '@/frontend/components/ui'
import { sourcesOn } from '@/shared/calculations/foods/foodSources'
import { YouPageRow } from '@/frontend/features/you/components/settings/YouPageRow'
import { YouSettingRows } from '@/frontend/features/you/components/settings/YouSettingRows'
import { youCountries } from '@/frontend/features/you/utils/settings/youCountries'
import { foodSettings } from '@/frontend/features/you/utils/settings/youSettings'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { useProfileChange } from '@/frontend/hooks/useProfileChange'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouFoodPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouFoodPage(_props: YouFoodPageProps): ReactElement {
  const app = useApp()
  const { t, user } = app
  const { mutate: save } = useProfileChange()
  const { foodSources, offCountry, allergens } = user.settings
  const countries = useMemo(() => youCountries(user.locale), [user.locale])
  return (
    <UiSection>
      <UiRowBox id="sources">
        <YouPageRow page="sources" value={sourcesOn(foodSources).length} />
      </UiRowBox>
      <UiRowBox id="country">
        <UiSelectRow
          title={t('you.country')}
          searchPlaceholder={t('you.country.search')}
          none={offCountry ?? ''}
          options={uiChoices(
            [
              { value: '', label: t('you.country.all'), sign: <UiIcon name="globe" look="flag" /> },
              ...countries.map((country) => ({ ...country, sign: <UiFlag country={country.value} /> })),
            ],
            offCountry ?? '',
            (code) => save({ settings: { offCountry: code || null } }),
          )}
        />
      </UiRowBox>
      <UiRowBox id="allergens">
        <YouPageRow page="allergens" value={allergens.length || t('you.allergens.none')} />
      </UiRowBox>
      <YouSettingRows settings={foodSettings(app)} />
    </UiSection>
  )
}
