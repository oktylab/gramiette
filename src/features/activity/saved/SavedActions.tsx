'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { titleOf, useRemoveActivity } from '@/components/activity'
import type { Activity } from '@/contracts/activities'
import { lineOf } from '@/domain/activity'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { saveText } from '@/page/native/files/saveText'
import { gpx } from '@/rules/activity/gpx'
import { CorrectSheet } from './CorrectSheet'
import { RenameSheet } from './RenameSheet'

interface SavedActionsProps {
  item: Activity
  onCut?: (() => void) | undefined
}

// What can be done with one that is over, in plain words at the end of its page.
export function SavedActions({ item, onCut }: SavedActionsProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const removeOne = useRemoveActivity()
  const { save } = useSave()
  const [open, setOpen] = useState<'name' | 'numbers' | null>(null)
  const { startedAt, date } = item
  const track = lineOf(item.track)
  const name = titleOf(item, t)

  async function remove(): Promise<void> {
    if (await removeOne(item)) goBack(router, '/activity')
  }
  const file = (): Promise<void> =>
    save(async () => {
      if (track) await saveText(`${date}-${item.kind}.gpx`, 'application/gpx+xml', gpx({ name, startedAt, track }))
    })

  return (
    <>
      <div className="act-deeds">
        <button type="button" onClick={() => setOpen('name')}>
          {t('act.rename')}
        </button>
        {onCut && (
          <button type="button" onClick={onCut}>
            {t('act.cut')}
          </button>
        )}
        {track ? (
          <button type="button" onClick={() => void file()}>
            {t('act.file')}
          </button>
        ) : (
          <button type="button" onClick={() => setOpen('numbers')}>
            {t('act.correct')}
          </button>
        )}
        <button type="button" className="red" onClick={() => void remove()}>
          {t('common.delete')}
        </button>
      </div>
      <RenameSheet open={open === 'name'} item={item} onClose={() => setOpen(null)} />
      <CorrectSheet open={open === 'numbers'} item={item} onClose={() => setOpen(null)} />
    </>
  )
}
