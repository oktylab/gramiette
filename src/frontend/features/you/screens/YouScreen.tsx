'use client'
import Skeleton from 'react-loading-skeleton'
import { type ReactElement, useState } from 'react'
import { UiAnswer, UiHeader, UiSearchField, UiWaiting } from '@/frontend/components/ui'
import { YouFoundSettings } from '@/frontend/features/you/components/settings/YouFoundSettings'
import { YouPlanField } from '@/frontend/features/you/components/settings/YouPlanField'
import { YouSettingGroups } from '@/frontend/features/you/components/settings/YouSettingGroups'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouScreen(_props: YouScreenProps): ReactElement {
  const { t, user } = useApp()
  const [query, setQuery] = useState('')
  const plan = (
    <UiAnswer>
      <Skeleton count={1.6} />
    </UiAnswer>
  )
  return (
    <>
      <UiHeader title={<span className="-me-cut block truncate pe-cut">{user.displayName || t('you.title')}</span>} />
      <UiWaiting fallback={plan}>
        <YouPlanField />
      </UiWaiting>
      <UiSearchField value={query} onChange={setQuery} placeholder={t('you.search')} />
      {query.trim() ? <YouFoundSettings query={query} /> : <YouSettingGroups />}
    </>
  )
}
