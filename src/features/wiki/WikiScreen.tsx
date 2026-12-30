'use client'
import { type ReactElement, useState } from 'react'
import { Header, SearchField, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { WikiPages } from './WikiPages'

// Every article by subject, and a search through their text.
export function WikiScreen(): ReactElement {
  const { t } = useApp()
  const [words, setWords] = useState('')
  return (
    <div className="reading">
      <Header title={t('wiki.title')} back={{ label: t('common.back'), to: '/you' }} />
      <SearchField still value={words} onChange={setWords} placeholder={t('wiki.search')} />
      <Waits name="wiki">
        <WikiPages words={words} />
      </Waits>
    </div>
  )
}
