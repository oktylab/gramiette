import type { ReactElement, ReactNode } from 'react'
import { MEASURE_KINDS, type MeasureKind } from '@/shared/enums/body'
import { UiColumn, UiColumns, UiPanel } from '@/frontend/components/ui'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'
import { ProgressBodyFatRow } from './ProgressBodyFatRow'
import { ProgressKindCard } from './ProgressKindCard'
import { ProgressKindRow } from './ProgressKindRow'
import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressMeasuredKindsProps {
  measured: BodyMeasurements
  picked: MeasureKind | null
  onPick: (kind: MeasureKind) => void
  button: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressMeasuredKinds({ measured, picked, onPick, button }: ProgressMeasuredKindsProps): ReactElement {
  const isWide = useUiWide()
  const known = MEASURE_KINDS.filter((kind) => kind !== 'bodyFat' && measured.latest(kind))
  const shown = (isWide && picked) || known[0]
  const card = shown && <ProgressKindCard key={shown} kind={shown} measured={measured} />
  const listed = known.filter((kind) => isWide || kind !== shown)
  return (
    <UiColumns>
      <UiColumn>
        {!isWide && card}
        <UiPanel>
          {listed.map((kind) => (
            <ProgressKindRow key={kind} kind={kind} measured={measured} onPick={() => onPick(kind)} />
          ))}
          <ProgressBodyFatRow measured={measured} onHistory={() => onPick('bodyFat')} />
        </UiPanel>
        {button}
      </UiColumn>
      {isWide && card && <UiColumn>{card}</UiColumn>}
    </UiColumns>
  )
}
