import type { ReactElement } from 'react'
import { durationText, useWay } from '@/components/activity'
import type { ActivityKind } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import type { Part } from '@/rules/activity/partsOf'
import type { Profile } from '@/rules/activity/profile'
import { PartSign } from './PartSign'
import { partKind } from './partKind'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { useClock } from './useClock'

interface PartListProps {
  way: SavedWay
  profile: Profile
  kind: ActivityKind
  startedAt: string
  onChoose: (part: Part) => void
}

// All that happened, one after the other, as it is drawn on the map. What is wrong is tapped, here or there.
export function PartList({ way, profile, kind, startedAt, onChoose }: PartListProps): ReactElement {
  const { t } = useApp()
  const units = useWay()
  const clock = useClock(way.fixes, startedAt)

  function sizeOf({ is, steps, began, ended }: Part): string {
    if (is !== 'gone' || !steps) return durationText(ended - began, t)
    const [from, to] = steps.map((step) => profile.along[step] ?? 0)
    const { value, unit } = units.far((to ?? 0) - (from ?? 0))
    return `${value} ${unit}`
  }

  return (
    <div className="part">
      <h2 className="part-title">{t('act.part.fix')}</h2>
      <ul className="part-list num">
        {way.parts.map((part) => (
          <li key={part.from}>
            <button type="button" onClick={() => onChoose(part)}>
              <PartSign is={part.is} />
              <span>
                <b>{t(`act.part.${partKind(part, kind)}`)}</b>
                <small>{clock(part.from, part.to)}</small>
              </span>
              <em>{sizeOf(part)}</em>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
