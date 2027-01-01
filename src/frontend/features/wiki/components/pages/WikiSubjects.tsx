import type { ReactElement } from 'react'
import { UiRow, UiSection } from '@/frontend/components/ui'
import { type Wiki, WikiGroup } from '@/frontend/schemas/wiki'
import { useApp } from '@/frontend/hooks/app/useApp'
import { WikiPageRows } from './WikiPageRows'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface WikiSubjectsProps {
  wiki: Wiki
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function WikiSubjects({ wiki: { pages, refs } }: WikiSubjectsProps): ReactElement {
  const { t } = useApp()
  const groups = WikiGroup.options.map((group) => ({ group, pages: pages.filter((page) => page.group === group) }))
  return (
    <>
      {groups
        .filter((one) => one.pages.length > 0)
        .map((one) => (
          <UiSection key={one.group} title={t(`wiki.group.${one.group}`)}>
            <WikiPageRows pages={one.pages} />
          </UiSection>
        ))}
      <UiSection>
        <UiRow
          title={t('wiki.allSources')}
          value={<span className="tabular-nums">{Object.keys(refs).length}</span>}
          hasChevron
          href="/wiki/sources"
        />
      </UiSection>
    </>
  )
}
