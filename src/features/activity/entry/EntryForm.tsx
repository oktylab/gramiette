'use client'
import { type ReactElement, useState } from 'react'
import { titleOf, useWay } from '@/components/activity'
import { PastDayPill } from '@/components/body/PastDayPill'
import { SheetFoot, TextField, TimePill } from '@/components/ui'
import { ACTIVITY_LIMITS } from '@/config/activity'
import type { ActivityLine } from '@/contracts/activities'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { momentOn } from '@/page/format/days'
import { asksDistance, type Draft } from './draft'
import { NumberRow } from './NumberRow'
import { SetRows } from './SetRows'

interface EntryFormProps {
  first: Draft
  last: ActivityLine | null
  /** the phone recorded its way: how long and how far is not typed */
  isMeasured?: boolean
  label: string
  onSave: (draft: Draft) => Promise<void>
}

// One activity in fields, the same for one that is added and one that is changed.
export function EntryForm({ first, last, isMeasured = false, label, onSave }: EntryFormProps): ReactElement {
  const { t } = useApp()
  const { unit } = useWay()
  const { saving, save } = useSave()
  const [draft, setDraft] = useState(first)
  const set = (part: Partial<Draft>): void => setDraft({ ...draft, ...part })
  const { kind, name, day, time, minutes, far, detail } = draft
  const startedAt = momentOn(day, time).toISOString()
  return (
    <div className="grid gap-4">
      <div className="sect-b">
        <div className="lrow">
          <span className="lrow-m">{t('act.when')}</span>
          <span className="flex gap-2">
            <PastDayPill day={day} label={t('food.day')} onChange={(next) => set({ day: next })} />
            <TimePill value={time} label={t('act.graph.time')} onChange={(next) => set({ time: next })} />
          </span>
        </div>
        {!isMeasured && (
          <>
            <NumberRow label={t('act.long')} value={minutes} onChange={(next) => set({ minutes: next })} unit="min" />
            {asksDistance(draft) && (
              <NumberRow
                label={t('act.graph.distance')}
                value={far}
                onChange={(next) => set({ far: next })}
                unit={unit}
              />
            )}
            <SetRows detail={detail} last={last?.detail ?? null} onChange={(next) => set({ detail: next })} />
          </>
        )}
      </div>
      <TextField
        label={t('act.name')}
        value={name}
        onChange={(next) => set({ name: next })}
        placeholder={titleOf({ kind, name: null, startedAt }, t)}
        maxLength={ACTIVITY_LIMITS.nameLength}
      />
      <SheetFoot label={label} isOff={saving || !minutes} onGo={() => save(() => onSave(draft))} />
    </div>
  )
}
