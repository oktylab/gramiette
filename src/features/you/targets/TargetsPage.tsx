import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useTargetsToday } from '@/features/you/useTargetsToday'
import { TargetsForm } from './TargetsForm'

export function TargetsPage(): ReactElement {
  const { data } = useTargetsToday()
  return (
    <SettingsPage id="targets">
      {data ? (
        <TargetsForm key={JSON.stringify(data.base)} base={data.base ?? {}} history={data.history} />
      ) : (
        <Skeleton height={300} />
      )}
    </SettingsPage>
  )
}
