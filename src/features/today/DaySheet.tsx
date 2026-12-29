'use client'
import { type ReactElement, useState } from 'react'
import { Chips, Field, Info, Segmented, Sheet } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { type DayInput, days } from '@/contracts/days'
import { DAY_STATUSES, DAY_TAGS, type DayInfo, type DayTag } from '@/domain/dayInfo'
import { filled } from '@/domain/typedText'
import { ask } from '@/page/api/ask'
import { useAtOnce } from '@/page/api/useAtOnce'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'

interface Props {
  date: string
  info: DayInfo
  onClose: () => void
}

export function DaySheet({ date, info, onClose }: Props): ReactElement {
  const { t, user } = useApp()
  const change = useChange()
  const [{ status, tags: chosen }, tap] = useAtOnce({ status: info.status, tags: info.tags })
  const save = (body: DayInput): Promise<boolean> =>
    change({ changed: days, work: () => ask(days.save, { params: { date }, body }) })
  const [note, setNote] = useState(info.note ?? '')
  const tags = DAY_TAGS.filter((tag) => tag !== 'period' || user.sex !== 'male' || info.tags.includes(tag))
  function toggle(tag: DayTag): void {
    const next = chosen.includes(tag) ? chosen.filter((other) => other !== tag) : [...chosen, tag]
    tap({ status, tags: next }, 'tags', () => save({ tags: next }))
  }
  // The note is kept however the sheet is closed.
  function close(): void {
    if (note.trim() !== (info.note ?? '')) void save({ note: filled(note) })
    onClose()
  }
  return (
    <Sheet open onClose={close} title={t('today.menu.day')}>
      <div className="lbl">{t('today.day.logged')}</div>
      <Segmented
        value={status}
        label={t('today.day.logged')}
        onChange={(next) => tap({ status: next, tags: chosen }, 'status', () => save({ status: next }))}
        options={DAY_STATUSES.map((value) => ({ value, label: t(`today.day.${value}`) }))}
      />
      <div className="lbl !mt-6 !flex items-center gap-2">
        {t('today.day.different')}
        <Info title={t('today.day.different')} wiki="water-weight" more={t('today.day.wiki')}>
          {t('today.day.different.info')}
        </Info>
      </div>
      <Chips
        wrap
        value={chosen}
        label={t('today.day.different')}
        onChange={toggle}
        options={tags.map((value) => ({ value, label: t(`today.tag.${value}`) }))}
      />
      <div className="mt-6">
        <Field label={t('today.note')}>
          {(id) => (
            <textarea
              id={id}
              className="field"
              rows={3}
              maxLength={LETTERS.dayNote}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
      </div>
    </Sheet>
  )
}
