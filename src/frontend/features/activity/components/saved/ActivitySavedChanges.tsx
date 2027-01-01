import { useMutation } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiRow, UiSelectRow, UiPanel } from '@/frontend/components/ui'
import { ActivityExportRow } from './ActivityExportRow'
import type { Activity } from '@/shared/schemas/activity/activities'
import { ACTIVITY_KINDS } from '@/shared/enums/activity'
import { activityMutations } from '@/frontend/queries/activityMutations'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySavedChangesProps {
  item: Activity
  onEdit: (() => void) | null
  onRemove: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySavedChanges({ item, onEdit, onRemove }: ActivitySavedChangesProps): ReactElement {
  const { t } = useApp()
  const { id, kind: now } = item
  const { mutate: change } = useMutation(activityMutations.change(id))
  return (
    <UiPanel as={<section className="mt-18 [--spacing-bleed:20px]" />}>
      <UiSelectRow
        icon={now}
        title={t('activity.what')}
        options={uiChoices(
          ACTIVITY_KINDS.map((value) => ({ value, label: t(`activity.kind.${value}`) })),
          now,
          (kind) => change({ kind }),
        )}
      />
      {onEdit && <UiRow icon="pencil" title={t('activity.edit')} hasChevron onClick={onEdit} />}
      <ActivityExportRow item={item} />
      <UiRow icon="trash" title={t('common.delete')} isDanger onClick={onRemove} />
    </UiPanel>
  )
}
