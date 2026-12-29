import type { ReactElement } from 'react'
import { Item } from '@/components/settings/Item'
import { SwitchRow } from '@/components/settings/SwitchRow'
import { Row, TimePill } from '@/components/ui'
import { useNotAllowed } from '@/features/you/reminders/useNotAllowed'
import { useApp } from '@/page/app/useApp'
import type { MealDraft } from './mealDraft'

interface MealTimesProps {
  draft: MealDraft
  onChange: (draft: MealDraft) => void
}

// When it begins, and when to be asked about it if nothing was logged.
export function MealTimes({ draft, onChange }: MealTimesProps): ReactElement {
  const { t } = useApp()
  const { from, reminder } = draft
  const why = useNotAllowed()
  return (
    <div className="sect-b mt-3">
      <Item>
        <Row title={t('you.meals.from')}>
          <TimePill
            value={from}
            none={t('you.meals.never')}
            label={t('you.meals.from')}
            onChange={(time) => onChange({ ...draft, from: time })}
          />
        </Row>
      </Item>
      <SwitchRow
        title={t('you.meals.remind')}
        subtitle={reminder.enabled && why ? why : undefined}
        checked={reminder.enabled}
        onChange={(enabled) => onChange({ ...draft, reminder: { ...reminder, enabled } })}
      >
        {reminder.enabled && (
          <TimePill
            value={reminder.time}
            label={t('you.remind.time', { name: t('you.meals.remind') })}
            onChange={(time) => onChange({ ...draft, reminder: { ...reminder, time } })}
          />
        )}
      </SwitchRow>
    </div>
  )
}
