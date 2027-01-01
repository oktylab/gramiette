import type { ReactElement } from 'react'
import { UiRow } from '@/frontend/components/ui'
import type { MeasureKind } from '@/shared/enums/body'
import { useApp } from '@/frontend/hooks/app/useApp'
import { progressChangeText } from '@/frontend/features/progress/utils/body/progressChangeText'
import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressKindRowProps {
  kind: MeasureKind
  measured: BodyMeasurements
  onPick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressKindRow({ kind, measured, onPick }: ProgressKindRowProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  const last = measured.latest(kind)
  if (!last) return null
  return (
    <UiRow
      title={t(`progress.kind.${kind}`)}
      subtitle={progressChangeText(measured.of(kind), measured, t, { fmt, locale: user.locale })}
      value={measured.text(kind, last.value)}
      hasChevron
      onClick={onPick}
    />
  )
}
