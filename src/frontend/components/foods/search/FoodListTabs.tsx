import type { ReactElement } from 'react'
import { UiIcon, UiChoice } from '@/frontend/components/ui'
import { FOOD_SEARCH } from '@/frontend/config/foods/foodSearch'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodSearch } from '@/frontend/hooks/foods/search/useFoodSearch'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodListTabsProps {
  search: FoodSearch
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodListTabs({ search }: FoodListTabsProps): ReactElement {
  const { t } = useApp()
  return (
    <UiChoice
      label={t('food.view')}
      options={uiChoices(
        search.tabs.map(({ tab, hasAny }) => ({
          value: tab,
          label: (
            <span className={uiLooks('flex items-center justify-center gap-6', !hasAny && 'opacity-45')}>
              <UiIcon name={FOOD_SEARCH.listIcons[tab]} />
              {t(`food.tab.${tab}`)}
            </span>
          ),
        })),
        search.tab,
        search.setTab,
      )}
    />
  )
}
