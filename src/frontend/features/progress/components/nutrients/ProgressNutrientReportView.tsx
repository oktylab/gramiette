import type { ReactElement } from 'react'
import type { DriCode } from '@/shared/enums/nutrients'
import { UiColumn, UiColumns } from '@/frontend/components/ui'
import { ProgressPickedNutrient } from '@/frontend/features/progress/components/nutrient/ProgressPickedNutrient'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { useUiWide } from '@/frontend/hooks/ui/useUiWide'
import { nutrientGroups } from '@/frontend/features/progress/utils/nutrients/progressNutrientGroups'
import { ProgressNutrientLists } from './ProgressNutrientLists'
import { useProgressNutrients } from '@/frontend/features/progress/hooks/useProgressNutrients'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressNutrientReportViewProps {
  date: string | null
  picked: DriCode | null
  onPick: (code: DriCode) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressNutrientReportView({ date, picked, onPick }: ProgressNutrientReportViewProps): ReactElement {
  const { finished } = useProgressRange()
  const report = useProgressNutrients(date ? { from: date, to: date } : finished)
  const isWide = useUiWide()
  const groups = nutrientGroups(report.items)
  const shown = picked ?? (groups.low[0] ?? report.items[0])?.code
  const hasHeading = [groups.low, groups.high, groups.between].some((items) => items.length > 0)
  const lists = (
    <ProgressNutrientLists
      groups={groups}
      hasMissingFacts={report.missing.length > 0}
      isWide={isWide}
      onPick={onPick}
    />
  )
  if (!isWide) return lists
  return (
    <UiColumns look="even">
      {lists}
      {shown && (
        <UiColumn>
          <ProgressPickedNutrient code={shown} hasHeading={hasHeading} />
        </UiColumn>
      )}
    </UiColumns>
  )
}
