import type { ReactElement } from 'react'
import { UiRow, UiButton, UiInfoButton } from '@/frontend/components/ui'
import { useProgressReadyEnergy } from '@/frontend/features/progress/hooks/useProgressReadyEnergy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { knownFat } from '@/frontend/features/progress/utils/body/progressTape'
import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressBodyFatRowProps {
  measured: BodyMeasurements
  onHistory: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressBodyFatRow({ measured, onHistory }: ProgressBodyFatRowProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  const energy = useProgressReadyEnergy()
  const fat = energy ? energy.body.fat : knownFat(measured, user)
  if (!fat) return null
  const title = (
    <span className="inline-flex items-center gap-6">
      {t('progress.kind.bodyFat')}
      <UiInfoButton title={t('progress.kind.bodyFat')} wiki="body-fat-methods" more={t('common.readMore')}>
        {t('progress.fat.info', { n: Math.round(fat.sd) })}
      </UiInfoButton>
    </span>
  )
  return (
    <UiRow
      title={title}
      subtitle={t(`progress.fat.${fat.source}`)}
      value={`${fat.source === 'measured' ? '' : '~'}${fmt.num(fat.pct, 0)} %`}
    >
      {measured.of('bodyFat').length > 0 && (
        <UiButton look="aside" size="small" onClick={onHistory}>
          {t('progress.all')}
        </UiButton>
      )}
    </UiRow>
  )
}
