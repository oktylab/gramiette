'use client'
import { useRouter } from 'next/navigation'
import { type ReactElement, useState } from 'react'
import { titleOf } from '@/components/activity'
import { Menu } from '@/components/ui'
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

interface SavedMenuProps {
  item: Activity
  onCut?: (() => void) | undefined
}

// What can be done with one that is over.
export function SavedMenu({ item, onCut }: SavedMenuProps): ReactElement {
  const { t } = useApp()
  const router = useRouter()
  const change = useChange()
  const { save } = useSave()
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
