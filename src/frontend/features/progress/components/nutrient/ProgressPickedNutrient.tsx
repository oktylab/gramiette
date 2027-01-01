import type { ReactElement } from 'react'
import type { DriCode } from '@/shared/enums/nutrients'
import { UiSection } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressNutrientDetail } from './ProgressNutrientDetail'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressPickedNutrientProps {
  code: DriCode
  hasHeading: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressPickedNutrient({ code, hasHeading }: ProgressPickedNutrientProps): ReactElement {
  const { t } = useApp()
  const name = t(`nutrient.${code}`)
  if (!hasHeading) return <ProgressNutrientDetail key={code} code={code} name={name} />
  return (
    <UiSection isBare title={<h2>{name}</h2>}>
      <ProgressNutrientDetail key={code} code={code} />
    </UiSection>
  )
}
