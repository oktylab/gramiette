import type { ReactElement } from 'react'
import { Row, SelectRow } from '@/components/ui'
import { activities, type Activity } from '@/contracts/activities'
import { ACTIVITY_KINDS } from '@/domain/activity'
import { ask } from '@/page/api/request'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'

interface SavedChangesProps {
  item: Activity
  onEdit: () => void
  onRemove: () => void
}

export function SavedChanges({ item, onEdit, onRemove }: SavedChangesProps): ReactElement {
  const { t } = useApp()
  const change = useChange()
  const { id, kind: now } = item
  return (
    <section className="sect-b act-changes">
      <SelectRow
        icon={now}
        title={t('act.what')}
        value={now}
        options={ACTIVITY_KINDS.map((value) => ({ value, label: t(`act.kind.${value}`) }))}
        onChange={(kind) =>
          void change({
            changed: activities,
            work: () => ask(activities.change, { params: { id }, body: { kind } }),
          })
        }
      />
      <Row icon="pencil" title={t('act.edit')} chevron onClick={onEdit} />
      <Row icon="trash" title={t('common.delete')} danger onClick={onRemove} />
    </section>
  )
}
