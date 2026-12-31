import type { ReactElement } from 'react'
import { UiSection } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { FOOD_SOURCE_LIST } from '@/shared/config/foods/foodSources'
import { YouSourceRow } from '@/frontend/features/you/components/settings/YouSourceRow'
import { useYouFoodSources } from '@/frontend/features/you/hooks/useYouFoodSources'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSourcesPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouSourcesPage(_props: YouSourcesPageProps): ReactElement {
  const { t } = useApp()
  const { isOn, turn } = useYouFoodSources()
  return (
    <>
      {[false, true].map((isOfCountry) => (
        <UiSection key={String(isOfCountry)} title={isOfCountry && t('you.sources.tables')}>
          {FOOD_SOURCE_LIST.filter(({ country }) => !!country === isOfCountry).map((source) => (
            <YouSourceRow
              key={source.id}
              source={source}
              isOn={isOn(source)}
              onChange={(turned) => turn(source, turned)}
            />
          ))}
        </UiSection>
      ))}
    </>
  )
}
