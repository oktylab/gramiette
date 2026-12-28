'use client'
import type { ReactElement } from 'react'
import { Info, Row } from '@/components/ui'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Measurements } from '@/features/progress/useMeasurements'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { useApp } from '@/page/app/useApp'
import type { User } from '@/contracts/profile'
import { fatFromTape } from '@/rules/body/tape'

// The error of the tape method, in points of body fat.
const TAPE_SD = 4

interface BodyFatRowProps {
  measured: Measurements
  onHistory: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
        <button type="button" className="btn plain xs -me-[12px]" onClick={onHistory}>
          {t('progress.all')}
        </button>
      )}
    </Row>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tapedFat({ latest }: Measurements, person: User): ReadyEnergy['body']['fat'] | null {
  const pct = fatFromTape(person, {
    neckCm: latest('neck')?.value,
    waistCm: latest('waist')?.value,
    hipsCm: latest('hips')?.value,
  })
  return pct === null ? null : { pct, source: 'tape', sd: TAPE_SD }
}
