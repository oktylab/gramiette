'use client'
import { type ReactElement, useState } from 'react'
import type { MeasureKind } from '@/domain/body'
import { useMeasurements } from '@/features/progress/data/useMeasurements'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { KindSheet } from './KindSheet'
import { MeasuredKinds } from './MeasuredKinds'
import { MeasureSheet } from './MeasureSheet'

export function BodyKinds(): ReactElement {
  const { t } = useApp()
  const measured = useMeasurements()
  const isWide = useWide()
  const [isMeasuring, setMeasuring] = useState(false)
  const [picked, setPicked] = useState<MeasureKind | null>(null)
  const button = (
    <button type="button" className="btn primary" onClick={() => setMeasuring(true)}>
      {t('progress.measure')}
    </button>
  )
  return (
    <>
      <MeasuredKinds measured={measured} picked={picked} onPick={setPicked} button={button} />
      {!isWide && picked && <KindSheet kind={picked} measured={measured} onClose={() => setPicked(null)} />}
      {isMeasuring && <MeasureSheet onClose={() => setMeasuring(false)} />}
    </>
  )
}
