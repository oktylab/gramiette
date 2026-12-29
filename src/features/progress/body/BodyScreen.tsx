'use client'
import { type ReactElement, useState } from 'react'
import { ErrorBox, Header, Skeleton } from '@/components/ui'
import type { MeasureKind } from '@/domain/body'
import { useMeasurements } from '@/features/progress/data/useMeasurements'
import { useApp } from '@/page/app/useApp'
import { useWide } from '@/page/app/useWide'
import { KindSheet } from './KindSheet'
import { MeasuredKinds } from './MeasuredKinds'
import { MeasureSheet } from './MeasureSheet'

export function BodyScreen(): ReactElement {
  const { t } = useApp()
  const measured = useMeasurements()
  const isWide = useWide()
  const [isMeasuring, setMeasuring] = useState(false)
  const [picked, setPicked] = useState<MeasureKind | null>(null)
  const { loaded, error, reload } = measured
  const button = (
    <button type="button" className="btn primary" onClick={() => setMeasuring(true)}>
      {t('progress.measure')}
    </button>
  )
  return (
    <>
      <Header title={t('progress.link.body')} back={{ label: t('tab.progress'), to: '/progress' }} />
      {error && <ErrorBox error={error} onRetry={() => void reload()} t={t} stale={loaded} />}
      {!loaded && !error && <Skeleton height={320} />}
      {loaded && (
        <MeasuredKinds
          measured={measured}
          picked={picked}
          onPick={setPicked}
          onMeasure={() => setMeasuring(true)}
          button={button}
        />
      )}
      {!isWide && picked && <KindSheet kind={picked} measured={measured} onClose={() => setPicked(null)} />}
      {isMeasuring && <MeasureSheet measured={measured} onClose={() => setMeasuring(false)} />}
    </>
  )
}
