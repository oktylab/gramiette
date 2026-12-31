import { type ReactElement, useEffect, useState } from 'react'
import { UiCheckRow, UiSheet, UiSpanSheet, UiPanel } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import {
  type ProgressRange,
  type ProgressShownDay,
  spanWords,
} from '@/frontend/features/progress/utils/range/progressRange'
import { ProgressRangeButton } from './ProgressRangeButton'
import { useProgressRange } from '@/frontend/features/progress/hooks/useProgressRange'
import { useProgressWanted } from '@/frontend/features/progress/hooks/useProgressWanted'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressRangeChoiceProps {
  day?: ProgressShownDay | null | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressRangeChoice({ day }: ProgressRangeChoiceProps): ReactElement | null {
  const { t, fmt } = useApp()
  const range = useProgressRange()
  const { remember } = useProgressWanted()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `remember` stays the same
  useEffect(() => remember(range.range), [range.range])
  const [isOpen, setIsOpen] = useState(false)
  const [isPickingDates, setIsPickingDates] = useState(false)
  if (!range.offered.length) return null
  const { offered, facts, days } = range
  const pick = (one: ProgressRange): void => {
    if (one === 'own') return setIsPickingDates(true)
    range.choose(one)
    day?.onShow(false)
    setIsOpen(false)
  }
  const single = day && fmt.date(day.date, { day: 'numeric', month: 'short' })
  const chosen = day?.isShown ? null : range.range
  function showDay(): void {
    day?.onShow(true)
    setIsOpen(false)
  }
  return (
    <>
      <ProgressRangeButton range={chosen} own={days} day={day?.date} onOpen={() => setIsOpen(true)} />
      <UiSheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={t('progress.range')}>
        <UiPanel>
          {day && <UiCheckRow title={single} isChosen={day.isShown} onPick={showDay} />}
          {offered.map((one) => (
            <UiCheckRow
              key={one}
              title={t(`progress.range.${one}`)}
              subtitle={spanWords(range.shownOf(one), fmt, t)}
              isChosen={one === chosen}
              onPick={() => pick(one)}
            />
          ))}
        </UiPanel>
        {isPickingDates && (
          <UiSpanSheet
            value={days}
            label={t('progress.range.own')}
            min={facts.first ?? undefined}
            max={facts.today}
            onClose={() => setIsPickingDates(false)}
            onChange={(span) => {
              range.chooseDates(span)
              range.choose('own')
              day?.onShow(false)
              setIsOpen(false)
            }}
          />
        )}
      </UiSheet>
    </>
  )
}
