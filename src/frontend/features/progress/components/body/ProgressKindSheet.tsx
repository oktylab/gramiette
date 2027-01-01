import type { ReactElement } from 'react'
import { UiSheet, UiPanel } from '@/frontend/components/ui'
import type { MeasureKind } from '@/shared/enums/body'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressKindChart } from './ProgressKindChart'
import { ProgressReadings } from './ProgressReadings'
import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressKindSheetProps {
  kind: MeasureKind
  measured: BodyMeasurements
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressKindSheet({ kind, measured, onClose }: ProgressKindSheetProps): ReactElement {
  const { t, fmt } = useApp()

  return (
    <UiSheet isOpen onClose={onClose} title={t(`progress.kind.${kind}`)} size="full">
      <ProgressKindChart kind={kind} measured={measured} />
      <UiPanel space={5}>
        <ProgressReadings
          items={measured.of(kind)}
          dayText={(date) => fmt.date(date, { day: 'numeric', month: 'short', year: 'numeric' })}
          valueText={(value) => measured.text(kind, value)}
        />
      </UiPanel>
    </UiSheet>
  )
}
