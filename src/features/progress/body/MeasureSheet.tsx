'use client'
import { type ReactElement, useState } from 'react'
import { PastDayPill } from '@/components/body/PastDayPill'
import { Fold, Sheet, SheetFoot } from '@/components/ui'
import { readings } from '@/contracts/readings'
import { MEASURE_KINDS, type MeasureKind } from '@/domain/body'
import { useMeasurements } from '@/features/progress/data/useMeasurements'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { MeasureField, type MeasureFieldProps } from './MeasureField'

interface MeasureSheetProps {
  /** the only one that is asked for; without it those measured before, and the others below */
  start?: MeasureKind
  onClose: () => void
}

export function MeasureSheet({ start, onClose }: MeasureSheetProps): ReactElement {
  const { t } = useApp()
  const measured = useMeasurements()
  const { saving, save } = useSave()
  const [date, setDate] = useState(localISO())
  const [typed, setTyped] = useState<Partial<Record<MeasureKind, number | null>>>({})
  const used = MEASURE_KINDS.filter((kind) => measured.of(kind).length)
  const usual: readonly MeasureKind[] = used.length ? used : ['waist']
  const first = start ? [start] : usual
  const rest = start ? [] : MEASURE_KINDS.filter((kind) => !first.includes(kind))

  async function log(): Promise<void> {
    try {
      for (const kind of MEASURE_KINDS) {
        const shown = typed[kind]
        if (shown) await ask(readings.save, { body: { date, kind, value: measured.toStored(kind, shown) } })
      }
    } finally {
      // What was stored before a failure shows, the rest stays in the fields.
      invalidate(readings)
    }
    onClose()
  }

  const fieldOf = (kind: MeasureKind): MeasureFieldProps => ({
    kind,
    measured,
    value: typed[kind] ?? null,
    onChange: (value) => setTyped({ ...typed, [kind]: value }),
  })
  const isEmpty = !Object.values(typed).some(Boolean)
  return (
    <Sheet
      open
      onClose={onClose}
      title={t('progress.measure')}
      action={<PastDayPill day={date} label={t('common.date')} onChange={setDate} />}
    >
      {first.map((kind) => (
        <MeasureField key={kind} {...fieldOf(kind)} />
      ))}
      {rest.length > 0 && (
        <div className="mt-3">
          <Fold title={t('progress.morePlaces')}>
            <div className="px-[18px] pb-2">
              {rest.map((kind) => (
                <MeasureField key={kind} {...fieldOf(kind)} />
              ))}
            </div>
          </Fold>
        </div>
      )}
      <SheetFoot label={t('common.save')} isOff={isEmpty || saving} onGo={() => save(log)} />
    </Sheet>
  )
}
