import { tileChoiceOf } from '@/frontend/features/activity/utils/edit/activityTiles'
import type { ActivityEditing } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ReactElement } from 'react'
import { UiButton, UiIconButton, UiChoice } from '@/frontend/components/ui'
import { ActivityEditStrip } from './ActivityEditStrip'
import { useApp } from '@/frontend/hooks/app/useApp'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityEditPanelProps {
  way: ActivitySavedWay
  editing: ActivityEditing
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityEditPanel({ way, editing }: ActivityEditPanelProps): ReactElement {
  const { t } = useApp()
  const { tile, say, undo, close } = editing
  const is = tile && tileChoiceOf(tile)
  return (
    <div
      className="grid grid-cols-1 gap-2 low:grid-cols-[minmax(0,1fr)_max-content_max-content] low:items-end"
      data-seen
      data-editing=""
    >
      <ActivityEditStrip way={way} editing={editing} />
      <div className="ml-16 flex min-h-44 items-center justify-between *:not-first:-ms-44">
        <div className="me-44 min-w-0 flex-[0_1_25rem] low:flex-none">
          <UiChoice
            look="words"
            label={t('activity.edit.what')}
            options={uiChoices(
              [
                { value: 'go', label: t(`activity.kind.${way.kind}`) },
                { value: 'stop', label: t('activity.edit.stop') },
                { value: 'out', label: t(is === 'out' ? 'activity.edit.cut' : 'activity.edit.leave') },
              ],
              is,
              say,
            )}
          />
        </div>
        {undo && <UiIconButton look="open" icon="undo" label={t('common.undo')} onClick={undo} />}
      </div>
      <UiButton
        look="primary"
        as={<button type="button" className="mt-8 low:mt-0 low:ml-20 low:w-auto low:px-32" />}
        onClick={close}
      >
        {t('common.done')}
      </UiButton>
    </div>
  )
}
