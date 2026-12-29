'use client'
import type { ReactElement, ReactNode } from 'react'
import { Row } from '@/components/ui'
import { MEASURE_KINDS, type MeasureKind } from '@/domain/body'
import type { Measurements } from '@/features/progress/useMeasurements'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { BodyFatRow } from './BodyFatRow'
import { changeText } from './changeText'
import { KindCard } from './KindCard'

const LENGTHS = MEASURE_KINDS.filter((kind) => kind !== 'bodyFat')

interface MeasuredKindsProps {
  measured: Measurements
  picked: MeasureKind | null
  onPick: (kind: MeasureKind) => void
  onMeasure: () => void
  /** below the list */
  button: ReactNode
}

export function MeasuredKinds({ measured, picked, onPick, onMeasure, button }: MeasuredKindsProps): ReactElement {
  const { t, fmt, user } = useApp()
  const isWide = useWide()
  // On a phone the first card is always the waist, which shows fat loss when the scale does not; beside a list the card
  // follows the tap.
  const shown = (isWide && picked) || 'waist'
  const card = <KindCard key={shown} kind={shown} measured={measured} />
  const row = (kind: MeasureKind): ReactElement => {
    const last = measured.latest(kind)
    const title = t(`progress.kind.${kind}`)
    if (!last) return <Row key={kind} title={title} value={t('progress.kind.none')} onClick={onMeasure} />
    return (
      <Row
        key={kind}
        title={title}
        subtitle={changeText(measured.of(kind), measured, t, { fmt, locale: user.locale })}
        value={measured.text(kind, last.value)}
        chevron
        onClick={() => onPick(kind)}
      />
    )
  }
  const listed = LENGTHS.filter((kind) => isWide || kind !== shown)
  return (
    <div className="cols">
      <div className="col">
        {!isWide && card}
        <div className="sect-b">
          {listed.map(row)}
          <BodyFatRow measured={measured} onHistory={() => onPick('bodyFat')} />
        </div>
        {button}
      </div>
      {isWide && <div className="col">{card}</div>}
    </div>
  )
}
