'use client'
import { type ReactElement, useState } from 'react'
import { PastDayPill } from '@/components/body/PastDayPill'
import { Fold, NumField, Sheet, SheetFoot } from '@/components/ui'
import { measurements } from '@/contracts/measurements'
import { MEASURE_KINDS, type MeasureKind } from '@/domain/body'
import type { Measurements } from '@/features/progress/useMeasurements'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'

interface MeasureSheetProps {
  measured: Measurements
  onClose: () => void
}

export function MeasureSheet({ measured, onClose }: MeasureSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const { saving, save } = useSave()
  const [date, setDate] = useState(localISO())
  const [typed, setTyped] = useState<Partial<Record<MeasureKind, number | null>>>({})
  const used = MEASURE_KINDS.filter((kind) => measured.of(kind).length)
  const first: readonly MeasureKind[] = used.length ? used : ['waist']
  const rest = MEASURE_KINDS.filter((kind) => !first.includes(kind))

  async function log(): Promise<void> {
    try {
      for (const kind of MEASURE_KINDS) {
        const shown = typed[kind]
        if (shown) await ask(measurements.save, { body: { date, kind, value: measured.toStored(kind, shown) } })
      }
    } finally {
      // What was stored before a failure shows, the rest stays in the fields.
      invalidate(measurements)
    }
    onClose()
  }

  const field = (kind: MeasureKind): ReactElement => {
    const last = measured.latest(kind)
    const name = t(`progress.kind.${kind}`)
    return (
      <div key={kind} className="flex min-h-[56px] items-center justify-between gap-3">
        <span className="min-w-0">{name}</span>
        <NumField
          label={name}
          digits={4}
          unit={measured.unit(kind)}
          value={typed[kind] ?? null}
          placeholder={last && fmt.num(measured.toShown(kind, last.value), 1)}
          onChange={(value) => setTyped({ ...typed, [kind]: value })}
        />
      </div>
    )
  }
  const isEmpty = !Object.values(typed).some(Boolean)
  return (
    <Sheet
      open
      onClose={onClose}
      title={t('progress.measure')}
      action={<PastDayPill day={date} label={t('common.date')} onChange={setDate} />}
    >
      {first.map(field)}
      {rest.length > 0 && (
        <div className="mt-3">
          <Fold title={t('progress.morePlaces')}>
            <div className="px-[18px] pb-2">{rest.map(field)}</div>
          </Fold>
        </div>
      )}
      <SheetFoot label={t('common.save')} isOff={isEmpty || saving} onGo={() => save(log)} />
    </Sheet>
  )
}
