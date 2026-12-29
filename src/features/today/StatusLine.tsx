'use client'
import type { ReactElement } from 'react'
import { energy } from '@/contracts/energy'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { signed } from '@/page/format/signed'
import { useBackupProblem } from '@/page/native/autoBackup'
import { useStoredText } from '@/page/storage/useStoredText'
import { newsOf } from './news'
import { NewsLine } from './NewsLine'

interface Props {
  date: string
  today: string
  /** kcal that this weekday has over the target or under it */
  delta: number
}

// One line at most.
export function StatusLine({ date, today, delta }: Props): ReactElement | null {
  const { t, fmt } = useApp()
  const backup = useBackupProblem()
  const state = useAnswer(energy.get, date === today ? { query: { date } } : null).data
  const [closed, close] = useStoredText('app-status-closed')
  const isCheckInDue = !!state?.ready && state.due
  const news = newsOf({ today, backup, isCheckInDue }, t).find(({ id }) => id !== closed)
  if (news) return <NewsLine news={news} onClose={() => close(news.id)} />
  if (!delta) return null
  return (
    <div className="status">
      <span className="num">
        {t(delta > 0 ? 'today.status.high' : 'today.status.low')}, {signed(delta, fmt.energy)}
      </span>
    </div>
  )
}
