import type { ReactElement } from 'react'
import { Icon, Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { FoodList } from './foodFilters'
import type { FoodSearch } from './useFoodSearch'

const ICONS: Record<FoodList, string> = { foods: 'carrot', products: 'barcode', mine: 'person' }

export function ListTabs({ search }: { search: FoodSearch }): ReactElement {
  const { t } = useApp()
  return (
    <Segmented
      label={t('food.view')}
      value={search.tab}
      onChange={search.setTab}
      options={search.tabs.map(({ tab, any }) => ({
        value: tab,
        label: (
          <span className={any ? 'fstab' : 'fstab none'}>
            <Icon name={ICONS[tab]} />
            {t(`food.tab.${tab}`)}
          </span>
        ),
      }))}
    />
  )
}
