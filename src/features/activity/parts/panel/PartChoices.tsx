import type { ReactElement } from 'react'
import { type ActivityKind, STRETCH_IS } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import type { Part } from '@/rules/activity/partsOf'
import type { Correcting } from '@/features/activity/parts/useCorrecting'
import { partKind } from './partKind'
import { PartSign } from './PartSign'

interface PartChoicesProps {
  part: Part
  kind: ActivityKind
  onSay: Correcting['say']
}

// The four things a stretch can be, each as it will look on the map.
export function PartChoices({ part, kind, onSay }: PartChoicesProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="part-choices" role="group" aria-label={t('act.part.what')}>
      {STRETCH_IS.map((is) => (
        // the phone was not sure, and nobody has said yet what it was
        <button key={is} type="button" aria-pressed={part.is === is} onClick={() => onSay(is)}>
          <PartSign is={is} />
          {t(is === 'break' ? 'act.part.leave' : `act.part.${partKind({ is, isSaid: true, isJump: false }, kind)}`)}
        </button>
      ))}
    </div>
  )
}
