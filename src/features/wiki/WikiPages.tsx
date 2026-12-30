import type { ReactElement } from 'react'
import { Empty, Section } from '@/components/ui'
import { useWiki } from '@/components/wiki/useWiki'
import { useApp } from '@/page/app/useApp'
import { findPages } from './findPages'
import { PageRow } from './PageRow'
import { Subjects } from './Subjects'

// All of them, or those with the words in them.
export function WikiPages({ words }: { words: string }): ReactElement {
  const { t } = useApp()
  const wiki = useWiki()
  const found = findPages(wiki.pages, words)
  if (!found) return <Subjects wiki={wiki} />
  if (!found.length) return <Empty icon="book" title={t('wiki.none')} />
  return (
    <Section>
      {found.map((page) => (
        <PageRow key={page.slug} page={page} />
      ))}
    </Section>
  )
}
