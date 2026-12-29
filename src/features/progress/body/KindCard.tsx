'use client'
import { type ReactElement, useState } from 'react'
import { Card, Info } from '@/components/ui'
import type { MeasureKind } from '@/domain/body'
import type { Measurements } from '@/features/progress/data/useMeasurements'
import { useApp } from '@/page/app/useApp'
import { waistToHeight } from '@/rules/body/tape'
import { KindChart } from './KindChart'
import { KindSheet } from './KindSheet'

interface KindCardProps {
  kind: MeasureKind
  measured: Measurements
}

export function KindCard({ kind, measured }: KindCardProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [showsAll, setShowsAll] = useState(false)
  const last = measured.latest(kind)
  const ratio = last && kind === 'waist' ? waistToHeight(last.value, user.heightCm) : null
  const all = last && (
    <button type="button" className="btn plain xs -me-[12px]" onClick={() => setShowsAll(true)}>
      {t('progress.all')}
    </button>
  )
  return (
    <Card title={t(`progress.kind.${kind}`)} action={all}>
      {last && (
        <div className="big">
          {fmt.num(measured.toShown(kind, last.value), 1)}
          <small>{measured.unit(kind)}</small>
        </div>
      )}
      {ratio !== null && (
        <p className="muted mt-2 flex items-center gap-1.5">
          {t('progress.whtr', { v: fmt.num(ratio, 2) })}
          <Info title={t('progress.whtr.title')} wiki="body-fat-methods" more={t('wiki.readMore')}>
            {t('progress.whtr.info')}
          </Info>
        </p>
      )}
      <KindChart kind={kind} measured={measured} />
      {showsAll && <KindSheet kind={kind} measured={measured} onClose={() => setShowsAll(false)} />}
    </Card>
  )
}
