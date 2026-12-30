import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { EditStrip } from '@/features/activity/strip/EditStrip'
import type { Editing } from '@/features/activity/tiles/tileChanges'
import type { SavedWay } from '@/features/activity/way/useSavedWay'
import { useApp } from '@/page/app/useApp'
import { Choices } from './Choices'

interface EditPanelProps {
  way: SavedWay
  editing: Editing
}

export function EditPanel({ way, editing }: EditPanelProps): ReactElement {
  const { t } = useApp()
  const { tile, say, undo } = editing
  return (
    <div className="edit" data-seen>
      <EditStrip {...{ way, editing }} />
      <div className="edit-row">
        <Choices tile={tile} kind={way.kind} onSay={say} />
        {undo && (
          <button type="button" className="iconbtn" aria-label={t('common.undo')} onClick={undo}>
            <Icon name="undo" />
          </button>
        )}
      </div>
    </div>
  )
}
