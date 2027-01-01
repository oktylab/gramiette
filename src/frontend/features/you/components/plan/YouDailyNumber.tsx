import type { ReactElement } from 'react'
import { UiRowBox } from '@/frontend/components/ui'
import type { TargetReasons } from '@/shared/schemas/energy/targets'
import type { YouPlanDraft } from '@/frontend/features/you/hooks/useYouPlanDraft'
import { YouNumberRow } from '@/frontend/features/you/components/settings/YouNumberRow'
import { useApp } from '@/frontend/hooks/app/useApp'
import { type YouMainTarget, specOf, targetName, unitOf } from '@/frontend/features/you/utils/plan/youTargetField'
import { targetWhy } from '@/frontend/features/you/utils/plan/youTargetWhy'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouDailyNumberProps {
  field: YouMainTarget
  draft: YouPlanDraft
  reasons: TargetReasons
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouDailyNumber({ field, draft, reasons }: YouDailyNumberProps): ReactElement {
  const words = useApp()
  const { t, fmt } = words
  const { shown, unit } = unitOf(field, fmt)
  const text = (value: number): string => `${fmt.num(shown(value), 0)} ${unit}`
  const value = draft.numbers[field]
  const isTyped = draft.isTyped(field)
  const automatic = draft.automatic(field)
  const why = targetWhy(field, automatic, { reasons, burn: draft.now.state.burn }, words)
  return (
    <UiRowBox id={field}>
      <YouNumberRow
        title={targetName(field, t)}
        subtitle={isTyped ? t('you.plan.typed') : undefined}
        text={value === undefined ? t('you.none') : <span className="tabular-nums">{text(value)}</span>}
        about={
          automatic === undefined || !isTyped
            ? why
            : t('you.plan.auto.why', { v: text(automatic), why: why ?? '' }).trim()
        }
        spec={specOf(field, fmt)}
        value={isTyped ? (value ?? null) : null}
        automatic={automatic}
        onChange={(typed) => {
          if (typed === null ? isTyped : !isTyped || typed !== value) draft.type(field, typed)
        }}
      />
    </UiRowBox>
  )
}
