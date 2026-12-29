'use client'
import Link from 'next/link'
import { type ReactElement, useState } from 'react'
import { useWay } from '@/components/activity'
import { Sheet } from '@/components/ui'
import { activities } from '@/contracts/activities'
import type { ActivityKind } from '@/domain/activity'
import { KindGrid } from '@/features/activity/ready/KindGrid'
import { lastOf } from '@/features/activity/lastOf'
import { useActivities } from '@/features/activity/useActivities'
import { ask, invalidate } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { haptic } from '@/page/native/haptics'
import { addedOf, type Draft, newDraft } from './draft'
import { EntryForm } from './EntryForm'

interface AddSheetProps {
  date: string
  /** it went to this day */
  onAdded: (date: string) => void
  onClose: () => void
}

// What was done and not recorded: first what it was, then when and how long. Today it can be recorded instead.
export function AddSheet({ date, onAdded, onClose }: AddSheetProps): ReactElement {
  const { t } = useApp()
  const { unitM } = useWay()
  const { list } = useActivities()
  const [kind, setKind] = useState<ActivityKind | null>(null)
  const last = kind && lastOf(list, kind)
  async function add(draft: Draft): Promise<void> {
    await ask(activities.add, { body: addedOf(draft, unitM) })
    haptic('done')
    invalidate(activities)
    onClose()
    onAdded(draft.day)
  }
  return (
    <Sheet open onClose={onClose} title={kind ? t(`act.kind.${kind}`) : t('act.add')}>
      {kind ? (
        <EntryForm first={newDraft(kind, date, last)} last={last} label={t('act.add.go')} onSave={add} />
      ) : (
        <div className="grid gap-4">
          <KindGrid kind={null} onChoose={setKind} />
          {date === localISO() && (
            <Link href="/activity" replace className="btn" onClick={onClose}>
              {t('act.recordNow')}
            </Link>
          )}
        </div>
      )}
    </Sheet>
  )
}
