'use client'
import type { ReactElement, ReactNode } from 'react'
import type { MeasureKind } from '@/domain/body'
import type { Measurements } from '@/features/progress/data/useMeasurements'
import { useWide } from '@/page/app/useWide'
import { BodyFatRow } from './BodyFatRow'
import { KindCard } from './KindCard'
import { KindRow } from './KindRow'
import { LENGTHS } from './MeasuredKinds.const'

interface MeasuredKindsProps {
  measured: Measurements
  picked: MeasureKind | null
  onPick: (kind: MeasureKind) => void
  onMeasure: () => void
  /** below the list */
  button: ReactNode
}

export function MeasuredKinds({ measured, picked, onPick, onMeasure, button }: MeasuredKindsProps): ReactElement {
  const isWide = useWide()
  // On a phone the first card is always the waist, which shows fat loss when the scale does not; beside a list the card
  // follows the tap.
  const shown = (isWide && picked) || 'waist'
  const card = <KindCard key={shown} kind={shown} measured={measured} />
  const listed = LENGTHS.filter((kind) => isWide || kind !== shown)
  return (
    <div className="cols">
      <div className="col">
        {!isWide && card}
        <div className="sect-b">
          {listed.map((kind) => (
            <KindRow key={kind} {...{ kind, measured, onMeasure }} onPick={() => onPick(kind)} />
          ))}
          <BodyFatRow measured={measured} onHistory={() => onPick('bodyFat')} />
        </div>
        {button}
      </div>
      {isWide && <div className="col">{card}</div>}
    </div>
  )
}
