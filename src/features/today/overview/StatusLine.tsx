'use client'
import { type ReactElement, useState } from 'react'
import { energy } from '@/contracts/energy'
import { CheckinSheet } from '@/features/progress'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { useBackupProblem } from '@/page/native/files/autoBackup'
import { useStoredText } from '@/page/storage/useStoredText'
import { newsOf } from './news'
import { NewsLine } from './NewsLine'

// One line at most, and the same on every day: what lies under it is rolled by a finger.
export function StatusLine({ today }: { today: string }): ReactElement {
  const { t } = useApp()
  const backup = useBackupProblem()
  const state = useAnswer(energy.get, { query: { date: today } }).data
  const [closed, close] = useStoredText('app-status-closed')
  const [isAsking, setAsking] = useState(false)
  const isCheckInDue = !!state?.ready && state.due
  const news = newsOf({ today, backup, isCheckInDue }, t).find(({ id }) => id !== closed)
  return (
    <>
      {news && <NewsLine news={news} onOpen={() => setAsking(true)} onClose={() => close(news.id)} />}
      {isAsking && state?.ready && <CheckinSheet energy={state} onClose={() => setAsking(false)} />}
    </>
  )
}
