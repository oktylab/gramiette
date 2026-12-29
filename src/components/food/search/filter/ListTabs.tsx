import type { ReactElement } from 'react'
import { Icon, Segmented } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { FoodSearch } from '@/components/food/search/useFoodSearch'
import { ICONS } from './ListTabs.const'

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
