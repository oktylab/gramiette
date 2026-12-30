'use client'
import { type ReactElement, useState } from 'react'
import { Header, SearchField, Waits } from '@/components/ui'
import { SourceList } from '@/features/wiki/pages/SourceList'
import { useApp } from '@/page/app/useApp'

export function SourcesScreen(): ReactElement {
  const { t } = useApp()
  const [words, setWords] = useState('')
  return (
    <div className="reading">
      <Header title={t('wiki.allSources')} back={{ label: t('wiki.title'), to: '/wiki' }} />
      <SearchField still value={words} onChange={setWords} placeholder={t('common.search')} />
      <Waits name="wiki.sources">
        <SourceList words={words} />
      </Waits>
    </div>
  )
}
