'use client'
import { type ReactElement, useState } from 'react'
import { SearchField } from '@/components/food'
import { Header, Section } from '@/components/ui'
import { SourceRow } from '@/components/wiki/SourceRow'
import { SourceSheet } from '@/components/wiki/SourceSheet'
import { useWiki } from '@/components/wiki/useWiki'
import type { WikiRef } from '@/contracts/wiki'
import { useApp } from '@/page/app/useApp'
import { findSources } from './findSources'

export function SourcesScreen(): ReactElement {
  const { t } = useApp()
  const wiki = useWiki()
  const [words, setWords] = useState('')
  const [open, setOpen] = useState<WikiRef | null>(null)
  const found = findSources(wiki?.refs ?? {}, words)
  return (
    <div className="reading">
      <Header title={t('wiki.allSources')} back={{ label: t('wiki.title'), to: '/wiki' }} />
      <SearchField still value={words} onChange={setWords} placeholder={t('common.search')} />
      {found.length > 0 && (
        <Section>
          {found.map(([key, source]) => (
            <SourceRow key={key} source={source} onOpen={setOpen} />
          ))}
        </Section>
      )}
      <SourceSheet source={open} onClose={() => setOpen(null)} />
    </div>
  )
}
