'use client'
import { type ReactElement, useState } from 'react'
import { Header, SearchField, Waits } from '@/components/ui'
import { FoundSettings } from '@/features/you/settings/FoundSettings'
import { PlanField } from '@/features/you/settings/PlanField'
import { SettingGroups } from '@/features/you/settings/SettingGroups'
import { useApp } from '@/page/app/useApp'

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
