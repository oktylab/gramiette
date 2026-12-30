import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { useApp } from '@/page/app/useApp'
import { Choices } from './Choices'
import { Strip } from './strip/Strip'
import type { Editing } from './useEditing'

interface EditPanelProps {
  way: SavedWay
  editing: Editing
}

// Two thin rows under the map: the way as a strip, and what the chosen part of it was. The line itself is put right on the
// map. Nothing here comes or goes, so that the map over it never has to move.
export function EditPanel({ way, editing }: EditPanelProps): ReactElement {
  const { t } = useApp()
  const { tile, say, undo } = editing
  return (
    <div className="edit" data-seen>
      <Strip {...{ way, editing }} />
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
