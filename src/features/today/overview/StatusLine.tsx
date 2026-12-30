'use client'
import type { ReactElement } from 'react'
import { energy } from '@/contracts/energy'
import { targets } from '@/contracts/targets'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { useBackupProblem } from '@/page/native/files/autoBackup'
import { useStoredText } from '@/page/storage/useStoredText'
import { newsOf } from './news'
import { NewsLine } from './NewsLine'

// One line at most, and the same on every day: what lies under it is rolled by a finger.
export function StatusLine({ today }: { today: string }): ReactElement | null {
  const { t } = useApp()
  const backup = useBackupProblem()
  const state = useAnswer(energy.get, { query: { date: today } }).data
  const goals = useAnswer(targets.get, { query: { date: today } }).data
  const [closed, close] = useStoredText('app-status-closed')
  const isCheckInDue = !!state?.ready && state.due
  const news = newsOf({ today, backup, isCheckInDue, hasTarget: !goals || !!goals.current }, t).find(
    ({ id }) => id !== closed,
  )
  return news ? <NewsLine news={news} onClose={() => close(news.id)} /> : null
}
