import type { ReactElement } from 'react'
import { Row, Section } from '@/components/ui'
import { type Wiki, WIKI_GROUPS } from '@/components/wiki/wikiFile'
import { useApp } from '@/page/app/useApp'
import { PageRow } from './PageRow'

export function Subjects({ wiki: { pages, refs } }: { wiki: Wiki }): ReactElement {
  const { t } = useApp()
  const groups = WIKI_GROUPS.map((group) => ({ group, pages: pages.filter((page) => page.group === group) }))
  return (
    <>
      {groups
        .filter((one) => one.pages.length > 0)
        .map((one) => (
          <Section key={one.group} title={t(`wiki.group.${one.group}`)}>
            {one.pages.map((page) => (
              <PageRow key={page.slug} page={page} />
            ))}
          </Section>
        ))}
      <Section>
        <Row
          title={t('wiki.allSources')}
          value={<span className="num">{Object.keys(refs).length}</span>}
          chevron
          href="/wiki/sources"
        />
      </Section>
    </>
  )
}
