import { type ReactElement, useState } from 'react'
import { BodyWeightField } from '@/frontend/components/body/BodyWeightField'
import { UiRow, UiRowBox } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { bodyRanges } from '@/frontend/utils/body/bodyRanges'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouTargetWeightRowProps {
  kg: number | null
  note?: string | undefined
  onChange: (kg: number | null) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouTargetWeightRow({ kg, note, onChange }: YouTargetWeightRowProps): ReactElement {
  const { t, fmt } = useApp()
  const { min, max } = bodyRanges().weightKg
  const [typed, setTyped] = useState<{ kg: number | null } | null>(null)
  const isOutside = (next: number | null): boolean => next !== null && (next < min || next > max)
  const whole = (limit: number): string => `${fmt.num(fmt.weightValue(limit), 0)} ${fmt.weightUnit}`

  function type(next: number | null): void {
    setTyped({ kg: next })
    if (!isOutside(next)) onChange(next)
  }

  function leave(): void {
    if (!typed) return
    setTyped(null)
    if (isOutside(typed.kg))
      noticeToasts.show(t('you.range.error', { min: whole(min), max: whole(max) }), { bad: true })
  }

  return (
    <UiRowBox id="targetKg">
      <UiRow look="field" title={t('goal.weight')} subtitle={note}>
        <span
          role="presentation"
          onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && leave()}
          onKeyDown={(event) => event.key === 'Enter' && event.target instanceof HTMLElement && event.target.blur()}
        >
          <BodyWeightField label={t('goal.weight')} kg={typed ? typed.kg : kg} onChange={type} />
        </span>
      </UiRow>
    </UiRowBox>
  )
}
