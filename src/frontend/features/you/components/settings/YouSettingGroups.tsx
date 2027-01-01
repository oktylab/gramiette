import type { ReactElement } from 'react'
import { UiColumn, UiColumns, UiRow, UiSection, UiWaitRows, UiWaiting } from '@/frontend/components/ui'
import { WIKI_SLUGS } from '@/frontend/config/wikiSlugs.gen'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouAppSection } from './YouAppSection'
import { YouPageRow } from './YouPageRow'
import { YouOwnSection } from './YouOwnSection'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSettingGroupsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouSettingGroups(_props: YouSettingGroupsProps): ReactElement {
  const { t } = useApp()
  return (
    <UiColumns look="groups">
      <UiColumn look="groups">
        <UiWaiting fallback={<UiWaitRows count={3} />}>
          <YouOwnSection />
        </UiWaiting>
      </UiColumn>
      <UiColumn look="groups">
        <YouAppSection />
        <UiSection>
          <UiRow
            icon="book"
            title={t('you.wiki')}
            value={t('you.wiki.pages', { n: WIKI_SLUGS.length })}
            hasChevron
            href="/wiki"
          />
          <YouPageRow page="help" />
          <YouPageRow page="developer" />
        </UiSection>
      </UiColumn>
    </UiColumns>
  )
}
