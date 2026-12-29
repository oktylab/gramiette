import { type ReactElement, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { NumberSheet } from '@/features/you/setting/NumberSheet'
import { Row } from '@/components/ui'
import type { TargetReasons } from '@/domain/targetReasons'
import { useApp } from '@/page/app/useApp'
import { type MainTarget, specOf, targetName, unitOf } from './targetFields'
import { targetWhy } from './targetWhy'
import type { PlanDraft } from '@/features/you/plan/usePlanDraft'

interface DailyNumberProps {
  field: MainTarget
  draft: PlanDraft
  reasons: TargetReasons
}

// The number, and a sheet to type another one or to let the app work it out again.
export function DailyNumber({ field, draft, reasons }: DailyNumberProps): ReactElement {
  const words = useApp()
  const { t, fmt } = words
  const [isOpen, setIsOpen] = useState(false)
  const { shown, unit } = unitOf(field, fmt)
  const text = (value: number): string => `${fmt.num(shown(value), 0)} ${unit}`
  const value = draft.numbers[field]
  const isTyped = draft.isTyped(field)
  const automatic = draft.automatic(field)
  const title = targetName(field, t)
  const why = targetWhy(field, automatic, { reasons, burn: draft.now.state.burn }, words)

  function done(typed: number | null): void {
    setIsOpen(false)
    if (typed === null ? isTyped : !isTyped || typed !== value) draft.type(field, typed)
  }

  return (
    <Item id={field}>
      <Row
        title={title}
        subtitle={isTyped ? t('you.plan.typed') : undefined}
        value={value === undefined ? t('you.none') : <span className="num">{text(value)}</span>}
        chevron
        onClick={() => setIsOpen(true)}
      />
      {isOpen && (
        <NumberSheet
          title={title}
          why={
            automatic === undefined || !isTyped
              ? why
              : t('you.plan.auto.why', { v: text(automatic), why: why ?? '' }).trim()
          }
          spec={specOf(field, fmt)}
          value={isTyped ? (value ?? null) : null}
          automatic={automatic}
          onDone={done}
        />
      )}
    </Item>
  )
}
