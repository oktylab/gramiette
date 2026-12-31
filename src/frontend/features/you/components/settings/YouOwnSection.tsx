import type { ReactElement } from 'react'
import { heightText } from '@/frontend/utils/body/bodyHeightText'
import { useBodyEnergy } from '@/frontend/hooks/body/useBodyEnergy'
import { UiRow, UiSection } from '@/frontend/components/ui'
import { YouPageRow } from './YouPageRow'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouOwnSectionProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouOwnSection(_props: YouOwnSectionProps): ReactElement {
  const { t, fmt, user } = useApp()
  const energy = useBodyEnergy()
  const weight = energy.ready && energy.body.scaleKg ? fmt.weight(energy.body.scaleKg) : null
  const height = user.heightCm ? heightText(user.heightCm, user.unitSystem === 'imperial') : null
  return (
    <UiSection>
      <YouPageRow page="body" value={weight ?? height ?? t('you.none')} />
      <UiRow icon="books" title={t('you.library')} hasChevron href="/library" />
    </UiSection>
  )
}
