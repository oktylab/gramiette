import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { UiDatePill, UiEmpty, UiSheetFoot } from '@/frontend/components/ui'
import { YouSpanScale } from '@/frontend/features/you/components/data/YouSpanScale'
import type { YouExportChoice, YouExportWanted } from '@/frontend/features/you/schemas/youExport'
import { spanPulled, sumOfSpan } from '@/frontend/features/you/utils/data/youSpan'
import { useApp } from '@/frontend/hooks/app/useApp'
import { profileQueries } from '@/frontend/queries/profileQueries'
import type { UiSpan } from '@/frontend/schemas/uiShapes'
import type { CsvKind } from '@/shared/enums/dataFiles'
import type { DayRange } from '@/shared/schemas/profile/fields'
import { addDays, daysBetween, eachDate } from '@/shared/utils/days'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouExportDaysProps {
  kind: CsvKind
  days: DayRange | null
  onPick: (choice: YouExportChoice) => void
  onMake: (wanted: YouExportWanted) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouExportDays({ kind, days, onPick, onMake }: YouExportDaysProps): ReactElement {
  const { t, fmt } = useApp()
  const { items } = useSuspenseQuery(profileQueries.filledDays(kind)).data
  const [first, last] = [items[0]?.date, items.at(-1)?.date]
  if (!first || !last) return <UiEmpty icon="calendar" title={t('you.export.none')} />
  const { from, to } = days ?? { from: first, to: last }
  const rowsOn = new Map(items.map(({ date, rows }) => [date, rows]))
  const amounts = eachDate(first, last).map((date) => rowsOn.get(date) ?? 0)
  const span = { from: daysBetween(first, from), to: daysBetween(first, to) + 1 }
  const pull = (side: keyof UiSpan, place: number): void => {
    const next = spanPulled(span, side, Math.round(place), { from: 0, to: amounts.length, least: 1 })
    onPick({ is: 'table', kind, days: { from: addDays(first, next.from), to: addDays(first, next.to - 1) } })
  }
  return (
    <>
      <div className="mb-8 flex flex-wrap justify-between gap-x-20 gap-y-8 text-14 font-620 tabular-nums">
        {(['from', 'to'] as const).map((side) => (
          <UiDatePill
            key={side}
            look="inline"
            label={t(`you.span.${side}`)}
            value={side === 'from' ? from : to}
            min={side === 'from' ? first : from}
            max={side === 'from' ? to : last}
            format={(day) => fmt.date(day, { day: 'numeric', month: 'short', year: 'numeric' })}
            onChange={(day) => pull(side, daysBetween(first, day) + (side === 'to' ? 1 : 0))}
          />
        ))}
      </div>
      <YouSpanScale amounts={amounts} span={span} onPull={pull} />
      <UiSheetFoot
        label={t('you.export.button')}
        isOff={!sumOfSpan(amounts, span)}
        onGo={() => onMake({ is: 'table', kind, days: { from, to } })}
      />
    </>
  )
}
