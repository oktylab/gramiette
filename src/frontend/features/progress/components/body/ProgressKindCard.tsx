import { type ReactElement, useState } from 'react'
import { UiCard, UiButton, UiInfoButton, UiFigure } from '@/frontend/components/ui'
import type { MeasureKind } from '@/shared/enums/body'
import { useApp } from '@/frontend/hooks/app/useApp'
import { waistToHeight } from '@/frontend/features/progress/utils/body/progressTape'
import { ProgressKindChart } from './ProgressKindChart'
import { ProgressKindSheet } from './ProgressKindSheet'
import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressKindCardProps {
  kind: MeasureKind
  measured: BodyMeasurements
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressKindCard({ kind, measured }: ProgressKindCardProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [isListed, setIsListed] = useState(false)
  const last = measured.latest(kind)
  const ratio = last && kind === 'waist' ? waistToHeight(last.value, user.heightCm) : null
  const all = last && (
    <UiButton look="aside" size="small" onClick={() => setIsListed(true)}>
      {t('progress.all')}
    </UiButton>
  )
  return (
    <UiCard title={t(`progress.kind.${kind}`)} action={all}>
      {last && (
        <UiFigure look="big" unit={measured.unit(kind)}>
          {fmt.num(measured.toShown(kind, last.value), 1)}
        </UiFigure>
      )}
      {ratio !== null && (
        <p className="mt-8 flex items-center gap-6 text-label-2">
          {t('progress.whtr', { v: fmt.num(ratio, 2) })}
          <UiInfoButton title={t('progress.whtr.title')} wiki="body-fat-methods" more={t('common.readMore')}>
            {t('progress.whtr.info')}
          </UiInfoButton>
        </p>
      )}
      <ProgressKindChart kind={kind} measured={measured} />
      {isListed && <ProgressKindSheet kind={kind} measured={measured} onClose={() => setIsListed(false)} />}
    </UiCard>
  )
}
