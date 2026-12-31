import { type ReactElement, useState } from 'react'
import { UiSheet } from '@/frontend/components/ui/sheet/UiSheet'
import { UiSheetFoot } from '@/frontend/components/ui/sheet/UiSheetFoot'
import { useApp } from '@/frontend/hooks/app/useApp'
import { UiCalendar } from './UiCalendar'
import type { UiLimits } from '@/frontend/utils/ui/uiDateLimits'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiSpanSheetProps extends UiLimits {
  value: { from: string; to: string }
  label: string
  onChange: (span: { from: string; to: string }) => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiSpanSheet({ value, label, min, max, onChange, onClose }: UiSpanSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const [span, setSpan] = useState(value)
  const [isLast, setIsLast] = useState(false)
  const { from, to } = span
  function take(date: string): void {
    if (!isLast) setSpan({ from: date, to: date > to ? date : to })
    else setSpan(date < from ? { from: date, to: from } : { from, to: date })
    setIsLast(!isLast)
  }
  function done(): void {
    onClose()
    onChange(span)
  }
  return (
    <UiSheet isOpen onClose={onClose} title={label}>
      <div className="mb-12 grid grid-cols-2 gap-8">
        {([false, true] as const).map((last) => (
          <button
            key={String(last)}
            type="button"
            className="grid gap-2 rounded-field bg-soft px-14 py-10 text-start aria-pressed:shadow-focus"
            aria-pressed={last === isLast}
            onClick={() => setIsLast(last)}
          >
            <span className="text-14 text-label-2">{t(last ? 'common.to' : 'common.from')}</span>
            <b className="tabular-nums">
              {fmt.date(last ? to : from, { day: 'numeric', month: 'short', year: 'numeric' })}
            </b>
          </button>
        ))}
      </div>
      <UiCalendar {...{ from, to, min, max }} onTake={take} />
      <UiSheetFoot label={t('common.done')} onGo={done} />
    </UiSheet>
  )
}
