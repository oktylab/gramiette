import type { ReactElement } from 'react'
import { ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Open } from '@/features/today/opened'
import { StatusLine } from './StatusLine'
import { SwipedDays } from './SwipedDays'
import type { ShownDay } from '@/features/today/data/useDay'

interface OverviewCardProps {
  date: string
  today: string
  shown: ShownDay
  onGo: (date: string) => void
  onOpen: Open
}

export function OverviewCard({ date, today, shown, onGo, onOpen }: OverviewCardProps): ReactElement {
  const { t } = useApp()
  const { day, goals, error, reload } = shown
  return (
    <>
      <StatusLine today={today} delta={goals?.delta ?? 0} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!day} />}
      <SwipedDays date={date} today={today} shown={shown} onGo={onGo} onOpen={() => onOpen({ is: 'details' })} />
    </>
  )
}
