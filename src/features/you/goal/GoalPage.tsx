import Link from 'next/link'
import type { ReactElement } from 'react'
import { Empty, Skeleton } from '@/components/ui'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useApp } from '@/page/app/useApp'
import { targetBody } from '@/rules/energy/targetBody'
import { GoalForm } from './GoalForm'

export function GoalPage(): ReactElement {
  const { t, user } = useApp()
  const { data } = useEnergyToday()
  const body = data?.ready ? targetBody(user, data) : null
  return (
    <SettingsPage id="goal">
      {!data && (
        <>
          <Skeleton height={170} />
          <Skeleton height={260} />
        </>
      )}
      {data?.ready && body && <GoalForm key={JSON.stringify([data.goal, data.current])} state={data} body={body} />}
      {data && !body && (
        <Empty
          icon="target"
          title={t('you.goal.facts')}
          action={
            <Link href="/welcome?from=settings" className="btn primary">
              {t('you.goal.setup')}
            </Link>
          }
        />
      )}
    </SettingsPage>
  )
}
