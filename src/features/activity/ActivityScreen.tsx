'use client'
import { useSearchParams } from 'next/navigation'
import type { ReactElement } from 'react'
import { ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { LiveView } from './live/LiveView'
import { ReadyPanel } from './ready/ReadyPanel'
import { SavedView } from './saved/SavedView'
import { useActivities } from './useActivities'

// One screen with three moments: ready to start, going on, and one that was done, which stands in the address.
export function ActivityScreen(): ReactElement | null {
  const { t } = useApp()
  const { list, going, isHere, error, retry } = useActivities()
  const id = useSearchParams().get('id')
  if (error) return <ErrorBox error={error} onRetry={retry} t={t} />
  if (!isHere) return null
  if (id) return <SavedView key={id} id={id} list={list} />
  return going ? <LiveView key={going.id} item={going} list={list} /> : <ReadyPanel list={list} />
}
