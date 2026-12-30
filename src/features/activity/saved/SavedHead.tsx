import type { ReactElement } from 'react'
import { titleOf } from '@/components/activity'
import { Icon, Menu } from '@/components/ui'
import { activities, type Activity } from '@/contracts/activities'
import { ACTIVITY_KINDS } from '@/domain/activity'
import { CardHead } from '@/features/activity/card/CardHead'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { relDay } from '@/page/format/days'

// What it was, which the person may know better than the app, and when.
export function SavedHead({ item }: { item: Activity }): ReactElement {
  const { t, fmt } = useApp()
  const change = useChange()
  const { id, kind: now, date, startedAt } = item
  return (
    <CardHead
      title={
        <h1>
          <Menu
            className="act-open"
            label={t('act.what')}
            items={ACTIVITY_KINDS.map((kind) => ({
              label: t(`act.kind.${kind}`),
              icon: kind,
              checked: kind === now,
              onClick: () =>
                void change({
                  changed: activities,
                  work: () => ask(activities.change, { params: { id }, body: { kind } }),
                }),
            }))}
          >
            {titleOf(item, t)}
            <Icon name="chevronDown" />
          </Menu>
        </h1>
      }
      aside={`${relDay(date, t, fmt.date)}, ${fmt.time(startedAt)}`}
    />
  )
}
