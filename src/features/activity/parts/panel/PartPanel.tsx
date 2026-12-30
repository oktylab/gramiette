import type { ReactElement } from 'react'
import { durationText, useWay } from '@/components/activity'
import { Icon } from '@/components/ui'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import type { Part } from '@/rules/activity/partsOf'
import type { Profile } from '@/rules/activity/profile'
import type { Correcting } from '@/features/activity/parts/useCorrecting'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { PartChoices } from './PartChoices'
import { PartHead } from './PartHead'
import { partKind } from './partKind'
import { PartSign } from './PartSign'
import { PartStrip } from './PartStrip'
import { useClock } from './useClock'

interface PartPanelProps {
  way: SavedWay
  profile: Profile
  kind: ActivityKind
  startedAt: string
  part: Part
  correcting: Correcting
}

// One stretch: what it was, what else it can have been, and how far it goes.
export function PartPanel({ way, profile, kind, startedAt, part, correcting }: PartPanelProps): ReactElement | null {
  const { t } = useApp()
  const units = useWay()
  const clock = useClock(way.fixes, startedAt)
  const { chosen, trim, say, takePoint } = correcting
  if (!chosen) return null
  const { stretch } = chosen
  const { t: times } = way.fixes
  const took = durationText((times[stretch.to] ?? 0) - (times[stretch.from] ?? 0), t)
  return (
    <div className="part" data-seen>
      <PartHead
        sign={<PartSign is={part.is} />}
        name={t(`act.part.${partKind(part, kind)}`)}
        about={[took, part.doubtM ? `± ${units.height(part.doubtM)}` : ''].filter(Boolean).join(' · ')}
      />
      <PartChoices part={part} kind={kind} onSay={say} />
      <PartStrip {...{ way, profile, stretch, clock }} onTrim={trim} />
      <div className="part-two">
        <button type="button" className="btn" onClick={takePoint}>
          <Icon name="route" />
          {t('act.part.points')}
        </button>
        <button type="button" className="btn" disabled={!part.isSaid} onClick={() => say('recorded')}>
          <Icon name="history" />
          {t('act.part.recorded')}
        </button>
      </div>
    </div>
  )
}
