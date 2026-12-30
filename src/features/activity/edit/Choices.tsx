import type { ReactElement } from 'react'
import { Segmented } from '@/components/ui'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { choiceOf } from './tiles/choiceOf'
import type { Choice } from './tiles/saidOn'
import type { Tile } from './tiles/tilesOf'

interface ChoicesProps {
  tile: Tile | null
  kind: ActivityKind
  onSay: (is: Choice) => void
}

// The three things a part of the way can have been, as words. The one it was is ink; none is until somebody or the phone knows.
export function Choices({ tile, kind, onSay }: ChoicesProps): ReactElement {
  const { t } = useApp()
  const is = tile && choiceOf(tile)
  return (
    <div className="edit-choices">
      <Segmented<Choice>
        label={t('act.edit.what')}
        value={is}
        options={[
          { value: 'go', label: t(`act.kind.${kind}`) },
          { value: 'stop', label: t('act.edit.stop') },
          { value: 'out', label: t(is === 'out' ? 'act.edit.cut' : 'act.edit.leave') },
        ]}
        onChange={onSay}
      />
    </div>
  )
}
