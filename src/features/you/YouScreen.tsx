'use client'
import { type ReactElement, useState } from 'react'
import { Header, SearchField, Waits } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { FoundSettings } from './search/FoundSettings'
import { PlanField } from './PlanField'
import { SettingGroups } from './SettingGroups'

// Every setting's page with its value now, and a search through all of them.
export function YouScreen(): ReactElement {
  const { t, user } = useApp()
  const [query, setQuery] = useState('')
  return (
    <>
      <Header title={<span className="block truncate">{user.displayName || t('you.title')}</span>} />
      <Waits name="you.plan">
        <PlanField />
      </Waits>
      <SearchField still value={query} onChange={setQuery} placeholder={t('you.search')} />
      {query.trim() ? <FoundSettings query={query} /> : <SettingGroups />}
    </>
  )
}
