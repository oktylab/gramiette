'use client'
import type { ReactElement } from 'react'
import type { DiaryDay } from '@/contracts/diary'
import { energy } from '@/contracts/energy'
import type { DayTargets } from '@/contracts/targets'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { useBackupProblem } from '@/page/native/autoBackup'
import { useStoredText } from '@/page/storage/useStoredText'
import { DayKind } from './DayKind'
import { newsOf } from './news'
import { NewsLine } from './NewsLine'

interface Props {
  date: string
  today: string
  day: DiaryDay | undefined
  kind: DayTargets['day'] | undefined
}

// One line at most.
export function StatusLine({ date, today, day, kind }: Props): ReactElement | null {
  const { t } = useApp()
  const backup = useBackupProblem()
  const state = useAnswer(energy.get, date === today ? { query: { date } } : null).data
  const [closed, close] = useStoredText('app-status-closed')
  const isCheckInDue = !!state?.ready && state.due
  const news = newsOf({ today, backup, isCheckInDue, day }, t).find(({ id }) => id !== closed)
  if (news) return <NewsLine news={news} onClose={() => close(news.id)} />
  return kind && (kind.delta !== 0 || kind.swapped) ? <DayKind date={date} kind={kind} /> : null
}
