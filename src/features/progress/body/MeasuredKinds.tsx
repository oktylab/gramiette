'use client'
import type { ReactElement, ReactNode } from 'react'
import type { MeasureKind } from '@/domain/body'
import { useWide } from '@/page/app/useWide'
import { BodyFatRow } from './BodyFatRow'
import { KindCard } from './KindCard'
import { KindRow } from './KindRow'
import { LENGTHS } from './lengths'
import type { Measurements } from './useMeasurements'

interface MeasuredKindsProps {
  measured: Measurements
  picked: MeasureKind | null
  onPick: (kind: MeasureKind) => void
  button: ReactNode
}

export function MeasuredKinds({ measured, picked, onPick, button }: MeasuredKindsProps): ReactElement {
  const isWide = useWide()
  const known = LENGTHS.filter((kind) => measured.latest(kind))
  const shown = (isWide && picked) || known[0]
  const card = shown && <KindCard key={shown} kind={shown} measured={measured} />
  const listed = known.filter((kind) => isWide || kind !== shown)
  return (
    <div className="cols">
      <div className="col">
        {!isWide && card}
        <div className="sect-b">
          {listed.map((kind) => (
            <KindRow key={kind} {...{ kind, measured }} onPick={() => onPick(kind)} />
          ))}
          <BodyFatRow measured={measured} onHistory={() => onPick('bodyFat')} />
        </div>
        {button}
      </div>
      {isWide && card && <div className="col">{card}</div>}
    </div>
  )
}
