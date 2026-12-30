import type { ReactElement } from 'react'
import { ErrorBox } from '@/components/ui'
import type { ShownDay } from '@/features/today/data/useDay'
import type { Open } from '@/features/today/opened'
import { useApp } from '@/page/app/useApp'
import { Overview } from './Overview'

export function DayOverview({ shown, onOpen }: { shown: ShownDay; onOpen: Open }): ReactElement {
  const { t } = useApp()
  const { day, goals, error, reload } = shown
  return (
    <>
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!day} />}
      {(!error || (day && goals)) && (
        <Overview
          eaten={day && goals ? day.totals : null}
          targets={goals?.current ?? null}
          delta={goals?.delta ?? 0}
          onOpen={() => onOpen({ is: 'details' })}
        />
      )}
    </>
  )
}
