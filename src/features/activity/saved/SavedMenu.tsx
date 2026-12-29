'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { useRemoveActivity } from '@/components/activity'
import { Menu } from '@/components/ui'
import type { Activity } from '@/contracts/activities'
import { EditSheet } from '@/features/activity/entry/EditSheet'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'

// What can be done with one that is over, across from the way back. The panel holds facts alone.
export function SavedMenu({ item }: { item: Activity }): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const removeOne = useRemoveActivity()
  const [open, setOpen] = useState(false)

  async function remove(): Promise<void> {
    if (await removeOne(item)) goBack(router, '/activity')
  }

  return (
    <>
      <div className="act-corner more">
        <Menu
          label={t('common.more')}
          className="iconbtn"
          items={[
            { label: t('common.edit'), icon: 'pencil', onClick: () => setOpen(true) },
            { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => void remove() },
          ]}
        />
      </div>
      <EditSheet open={open} item={item} onClose={() => setOpen(false)} />
    </>
  )
}
