import type { ReactElement } from 'react'
import { Segmented } from '@/components/ui'
import type { ActivityKind } from '@/domain/activity'
import { type Choice, choiceOf, type Tile } from '@/features/activity/tiles/tiles'
import { useApp } from '@/page/app/useApp'

interface ChoicesProps {
  tile: Tile | null
  kind: ActivityKind
  onSay: (is: Choice) => void
}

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
