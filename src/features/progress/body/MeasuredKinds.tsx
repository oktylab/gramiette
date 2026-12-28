'use client'
import type { ReactElement, ReactNode } from 'react'
import { Row } from '@/components/ui'
import type { MeasureKind } from '@/domain/body'
import type { Measurements } from '@/features/progress/useMeasurements'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { BodyFatRow } from './BodyFatRow'
import { changeText } from './changeText'
import { KindCard } from './KindCard'

interface MeasuredKindsProps {
  measured: Measurements
  /** those with at least one measurement */
  kinds: MeasureKind[]
  picked: MeasureKind | null
  onPick: (kind: MeasureKind) => void
  /** below the list */
  button: ReactNode
}

export function MeasuredKinds({ measured, kinds, picked, onPick, button }: MeasuredKindsProps): ReactElement {
  const { t, fmt, user } = useApp()
  const isWide = useWide()
  // The waist first: it shows fat loss when the scale does not.
  const first = kinds.find((kind) => kind === 'waist') ?? kinds[0]
  // On a phone the first card is always the same one; beside a list it follows the tap.
  const shown = isWide && picked && measured.of(picked).length ? picked : first
  const card = shown && <KindCard key={shown} kind={shown} measured={measured} />
  const listed = kinds.filter((kind) => isWide || kind !== shown)
  return (
    <div className="cols">
      <div className="col">
        {!isWide && card}
        <div className="sect-b">
          {listed.map((kind) => (
            <Row
              key={kind}
              title={t(`progress.kind.${kind}`)}
              subtitle={changeText(measured.of(kind), measured, t, { fmt, locale: user.locale })}
              value={measured.text(kind, measured.latest(kind)?.value ?? 0)}
              chevron
              onClick={() => onPick(kind)}
            />
          ))}
          <BodyFatRow measured={measured} onHistory={() => onPick('bodyFat')} />
        </div>
        {button}
      </div>
      {isWide && <div className="col">{card}</div>}
    </div>
  )
}
