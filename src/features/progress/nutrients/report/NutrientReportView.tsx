'use client'
import type { ReactElement } from 'react'
import type { DriCode } from '@/domain/nutrients'
import { useNutrients } from '@/features/progress/data/useNutrients'
import { useRange } from '@/features/progress/range/useRange'
import { useWide } from '@/page/app/useWide'
import { nutrientGroups } from './nutrientGroups'
import { NutrientLists } from './NutrientLists'
import { PickedNutrient } from '@/features/progress/nutrients/detail/PickedNutrient'

interface NutrientReportViewProps {
  /** only this day, and not those of the charts */
  date: string | null
  picked: DriCode | null
  onPick: (code: DriCode) => void
}

export function NutrientReportView({ date, picked, onPick }: NutrientReportViewProps): ReactElement {
  const { finished } = useRange()
  const report = useNutrients(date ? { from: date, to: date } : finished)
  const isWide = useWide()
  const groups = nutrientGroups(report.items)
  const shown = picked ?? (groups.low[0] ?? report.items[0])?.code
  const hasHeading = [groups.low, groups.high, groups.between].some((items) => items.length > 0)
  return (
    <div className={isWide ? 'cols even' : undefined}>
      <NutrientLists groups={groups} asksFacts={report.missing.length > 0} isWide={isWide} onPick={onPick} />
      {isWide && shown && (
        <div className="col">
          <PickedNutrient code={shown} hasHeading={hasHeading} />
        </div>
      )}
    </div>
  )
}
