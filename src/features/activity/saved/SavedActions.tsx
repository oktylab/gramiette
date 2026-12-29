'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { titleOf } from '@/components/activity'
import { activities, type Activity } from '@/contracts/activities'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/goBack'
import { saveText } from '@/page/native/saveText'
import { gpx } from '@/rules/activity/gpx'
import { CorrectSheet } from './CorrectSheet'
import { RenameSheet } from './RenameSheet'

interface SavedActionsProps {
  item: Activity
  onCut?: (() => void) | undefined
}

// Plain words at the very end of the page, deleting last.
export function SavedActions({ item, onCut }: SavedActionsProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const change = useChange()
  const { saving, save } = useSave()
  const [open, setOpen] = useState<'name' | 'numbers' | null>(null)
  const { id, track, startedAt, date } = item
  const name = titleOf(item, t)

  async function remove(): Promise<void> {
    const { kcal: _kcal, ...before } = item
    const isGone = await change({
      changed: activities,
      work: () => ask(activities.remove, { params: { id } }),
      done: t('common.deleted'),
      about: name,
      icon: 'trash',
      undo: () => ask(activities.putBack, { body: before }),
    })
    if (isGone) goBack(router, '/activity')
  }
  const file = (): Promise<void> =>
    save(async () => {
      if (track) await saveText(`${date}-${item.kind}.gpx`, 'application/gpx+xml', gpx({ name, startedAt, track }))
    })

  const row = (label: string, run: () => void, className = 'act-row'): ReactElement => (
    <button type="button" className={className} disabled={saving} onClick={run}>
      {label}
    </button>
  )
  return (
    <div className="act-ends">
      {row(t('act.rename'), () => setOpen('name'))}
      {onCut && row(t('act.cut'), onCut)}
      {track && row(t('act.file'), () => void file())}
      {!track && row(t('act.correct'), () => setOpen('numbers'))}
      {row(t('common.delete'), () => void remove(), 'act-row red')}
      <RenameSheet open={open === 'name'} item={item} onClose={() => setOpen(null)} />
      <CorrectSheet open={open === 'numbers'} item={item} onClose={() => setOpen(null)} />
    </div>
  )
}
