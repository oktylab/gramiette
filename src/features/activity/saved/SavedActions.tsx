'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { useRemoveActivity } from '@/components/activity'
import type { Activity } from '@/contracts/activities'
import { EditSheet } from '@/features/activity/entry/EditSheet'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'

// What can be done with one that is over, in plain words at the end of its page.
export function SavedActions({ item }: { item: Activity }): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const removeOne = useRemoveActivity()
  const [open, setOpen] = useState(false)

  async function remove(): Promise<void> {
    if (await removeOne(item)) goBack(router, '/activity')
  }

  return (
    <>
      <div className="act-deeds">
        <button type="button" onClick={() => setOpen(true)}>
          {t('act.edit')}
        </button>
        <button type="button" className="red" onClick={() => void remove()}>
          {t('common.delete')}
        </button>
      </div>
      <EditSheet open={open} item={item} onClose={() => setOpen(false)} />
    </>
  )
}
