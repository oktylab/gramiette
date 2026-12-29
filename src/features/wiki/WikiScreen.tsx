'use client'
import { type ReactElement, useState } from 'react'
import { SearchField } from '@/components/food'
import { Empty, Header, Section, Skeleton } from '@/components/ui'
import { useWiki } from '@/components/wiki/useWiki'
import { useApp } from '@/page/app/useApp'
import { findPages } from './findPages'
import { PageRow } from './PageRow'
import { Subjects } from './Subjects'

// Every article by subject, and a search through their text.
export function WikiScreen(): ReactElement {
  const { t } = useApp()
  const wiki = useWiki()
  const [words, setWords] = useState('')
  const found = wiki && findPages(wiki.pages, words)
  return (
    <div className="reading">
      <Header title={t('wiki.title')} back={{ label: t('common.back'), to: '/you' }} />
      <SearchField still value={words} onChange={setWords} placeholder={t('wiki.search')} />
      {!wiki && (
        <>
          <Skeleton height={220} gap={28} />
          <Skeleton height={220} />
        </>
      )}
      {wiki && !found && <Subjects wiki={wiki} />}
      {found && found.length === 0 && <Empty icon="book" title={t('wiki.none')} />}
      {found && found.length > 0 && (
        <Section>
          {found.map((page) => (
            <PageRow key={page.slug} page={page} />
          ))}
        </Section>
      )}
    </div>
  )
}
