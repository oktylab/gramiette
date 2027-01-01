import { type ReactElement, useState } from 'react'
import type { MeasureKind } from '@/shared/enums/body'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'
import { ProgressKindSheet } from './ProgressKindSheet'
import { ProgressMeasuredKinds } from './ProgressMeasuredKinds'
import { BodyMeasureSheet } from '@/frontend/components/body/BodyMeasureSheet'
import { useBodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressBodyKindsProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressBodyKinds(_props: ProgressBodyKindsProps): ReactElement {
  const { t } = useApp()
  const measured = useBodyMeasurements()
  const isWide = useUiWide()
  const [isMeasuring, setIsMeasuring] = useState(false)
  const [picked, setPicked] = useState<MeasureKind | null>(null)
  const button = (
    <UiButton look="primary" onClick={() => setIsMeasuring(true)}>
      {t('progress.measure')}
    </UiButton>
  )
  return (
    <>
      <ProgressMeasuredKinds measured={measured} picked={picked} onPick={setPicked} button={button} />
      {!isWide && picked && <ProgressKindSheet kind={picked} measured={measured} onClose={() => setPicked(null)} />}
      {isMeasuring && <BodyMeasureSheet onClose={() => setIsMeasuring(false)} />}
    </>
  )
}
