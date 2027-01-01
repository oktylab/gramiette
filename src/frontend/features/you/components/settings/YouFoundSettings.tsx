import type { ReactElement } from 'react'
import { UiEmpty, UiRow, UiSection } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { youSearchSettings } from '@/frontend/features/you/utils/settings/youSearchSettings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouFoundSettingsProps {
  query: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouFoundSettings({ query }: YouFoundSettingsProps): ReactElement {
  const { t } = useApp()
  const found = youSearchSettings(query, t)
  if (!found.length) return <UiEmpty icon="magnifier" title={t('you.search.none')} />
  return (
    <UiSection>
      {found.map(({ href, title, page }) => (
        <UiRow key={href} title={t(title)} subtitle={page && t(page)} hasChevron href={href} />
      ))}
    </UiSection>
  )
}
