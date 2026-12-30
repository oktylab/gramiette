'use client'
import type { ReactElement } from 'react'
import { Info, Row } from '@/components/ui'
import { useReadyEnergy } from '@/features/progress/energy/useReadyEnergy'
import { useApp } from '@/page/app/useApp'
import { tapedFat } from './lengths'
import type { Measurements } from './useMeasurements'

interface BodyFatRowProps {
  measured: Measurements
  onHistory: () => void
}

export function BodyFatRow({ measured, onHistory }: BodyFatRowProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  const energy = useReadyEnergy()
  const fat = energy ? energy.body.fat : tapedFat(measured, user)
  if (!fat) return null
  const title = (
    <span className="inline-flex items-center gap-1.5">
      {t('progress.kind.bodyFat')}
      <Info title={t('progress.kind.bodyFat')} wiki="body-fat-methods" more={t('wiki.readMore')}>
        {t('progress.fat.info', { n: Math.round(fat.sd) })}
      </Info>
    </span>
  )
  return (
    <Row
      title={title}
      subtitle={t(`progress.fat.${fat.source}`)}
      value={`${fat.source === 'measured' ? '' : '~'}${fmt.num(fat.pct, 0)} %`}
    >
      {measured.of('bodyFat').length > 0 && (
        <button type="button" className="btn plain sm at-end" onClick={onHistory}>
          {t('progress.all')}
        </button>
      )}
    </Row>
  )
}
