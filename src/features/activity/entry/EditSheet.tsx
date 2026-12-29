import type { ReactElement } from 'react'
import { useWay } from '@/components/activity'
import { Sheet } from '@/components/ui'
import { activities, type Activity } from '@/contracts/activities'
import { lineOf } from '@/domain/activity'
import { ask, invalidate } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { changesOf, type Draft, draftOf } from './draft'
import { EntryForm } from './EntryForm'

interface EditSheetProps {
  open: boolean
  item: Activity
  onClose: () => void
}

// The day, the time and the name of any activity, and the numbers of one whose way was not recorded.
export function EditSheet({ open, item, onClose }: EditSheetProps): ReactElement {
  const { t } = useApp()
  const { unitM } = useWay()
  const before = draftOf(item, unitM)
  async function store(draft: Draft): Promise<void> {
    await ask(activities.change, { params: { id: item.id }, body: changesOf(before, draft, unitM) })
    invalidate(activities)
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('act.edit')}>
      <EntryForm first={before} last={item} isMeasured={!!lineOf(item.track)} label={t('common.save')} onSave={store} />
    </Sheet>
  )
}
