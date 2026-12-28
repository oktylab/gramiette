'use client'
import type { ReactElement } from 'react'
import { days } from '@/contracts/days'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'

interface DayNotesProps {
  date: string
}

// What the person said about the day: how complete it is, what was different, and a note.
export function DayNotes({ date }: DayNotesProps): ReactElement | null {
  const { t } = useApp()
  const { data } = useAnswer(days.list, { query: { from: date, to: date } })
  const info = data?.items[0]
  if (!info) return null
  const { status, tags, note } = info
  return (
    <>
      {status === 'partial' && <p className="muted mt-3">{t('progress.cal.partial')}</p>}
      {status === 'fast' && <p className="muted mt-3">{t('today.day.fast')}</p>}
      {tags.length > 0 && <p className="muted mt-3">{tags.map((tag) => t(`today.tag.${tag}`)).join(', ')}</p>}
      {note && <p className="clamp mt-3 whitespace-pre-line">{note}</p>}
    </>
  )
}
