'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { titleOf, useRemoveActivity } from '@/components/activity'
import { Menu } from '@/components/ui'
import type { Activity } from '@/contracts/activities'
import { lineOf } from '@/domain/activity'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { goBack } from '@/page/gestures/pages/goBack'
import { saveText } from '@/page/native/files/saveText'
import { gpx } from '@/rules/activity/gpx'
import { CorrectSheet } from './CorrectSheet'
import { RenameSheet } from './RenameSheet'

interface SavedMenuProps {
  item: Activity
  onCut?: (() => void) | undefined
}

// What can be done with one that is over.
export function SavedMenu({ item, onCut }: SavedMenuProps): ReactElement {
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
      <Menu
        label={t('common.more')}
        items={[
          { label: t('act.rename'), icon: 'pencil', onClick: () => setOpen('name') },
          onCut && { label: t('act.cut'), icon: 'scissors', onClick: onCut },
          track && { label: t('act.file'), icon: 'share', onClick: () => void file() },
          !track && { label: t('act.correct'), icon: 'sliders', onClick: () => setOpen('numbers') },
          { label: t('common.delete'), icon: 'trash', danger: true, onClick: () => void remove() },
        ]}
      />
      <RenameSheet open={open === 'name'} item={item} onClose={() => setOpen(null)} />
      <CorrectSheet open={open === 'numbers'} item={item} onClose={() => setOpen(null)} />
    </>
  )
}
