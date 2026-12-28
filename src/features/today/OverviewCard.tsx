import type { ReactElement } from 'react'
import { ErrorBox } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { Open } from './opened'
import { StatusLine } from './StatusLine'
import { SwipedDays } from './SwipedDays'
import type { ShownDay } from './useDay'

interface Props {
  date: string
  today: string
  shown: ShownDay
  onGo: (date: string) => void
  onOpen: Open
}

export function OverviewCard({ date, today, shown, onGo, onOpen }: Props): ReactElement {
  const { t } = useApp()
  const { day, goals, error, reload } = shown
  return (
    <>
      <StatusLine date={date} today={today} day={day} kind={goals?.day} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={!!day} />}
      <SwipedDays date={date} today={today} shown={shown} onGo={onGo} onOpen={() => onOpen({ is: 'details' })} />
    </>
  )
}
