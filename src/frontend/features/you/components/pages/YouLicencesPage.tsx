import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiRow, UiSection } from '@/frontend/components/ui'
import { YOU_LICENCES } from '@/frontend/features/you/config/youLicences'
import { APP } from '@/shared/config/system/app'
import { useApp } from '@/frontend/hooks/app/useApp'
import { foodQueries } from '@/frontend/queries/foodQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouLicencesPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouLicencesPage(_props: YouLicencesPageProps): ReactElement {
  const { t } = useApp()
  const { items: tables } = useSuspenseQuery(foodQueries.sources()).data
  return (
    <>
      <UiSection title={t('you.licences.food')}>
        {tables.map(({ id, name, license }) => (
          <UiRow key={id} title={name} subtitle={license.name} hasChevron href={license.url} />
        ))}
      </UiSection>
      {(['map', 'app'] as const).map((part) => (
        <UiSection key={part} title={t(`you.licences.${part}`)}>
          {part === 'app' && (
            <UiRow title={APP.name} value="AGPL-3.0" hasChevron href="https://github.com/oktylab/gramiette" />
          )}
          {YOU_LICENCES[part].map(({ key, licence, href }) => (
            <UiRow key={key} title={t(key)} value={licence} hasChevron href={href} />
          ))}
        </UiSection>
      ))}
    </>
  )
}
