'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import { type Measurement, measurements } from '@/contracts/measurements'
import type { MeasureKind } from '@/domain/body'
import { ReadingRow } from '@/features/progress/ReadingRow'
import type { Measurements } from '@/features/progress/useMeasurements'
import { ask } from '@/page/api/ask'
import { useChange } from '@/page/api/useChange'
import { useApp } from '@/page/app/useApp'
import { KindChart } from './KindChart'

interface KindSheetProps {
  kind: MeasureKind
  measured: Measurements
  onClose: () => void
}

export function KindSheet({ kind, measured, onClose }: KindSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const change = useChange()

  function remove({ id, ...reading }: Measurement): void {
    void change({
      changed: measurements,
      work: () => ask(measurements.remove, { params: { id } }),
      done: t('common.deleted'),
      about: measured.text(kind, reading.value),
      icon: 'trash',
      undo: () => ask(measurements.save, { body: reading }),
    })
  }

  return (
    <Sheet open onClose={onClose} title={t(`progress.kind.${kind}`)} full>
      <KindChart kind={kind} measured={measured} />
      <div className="sect-b mt-5">
        {[...measured.of(kind)].reverse().map((item) => (
          <ReadingRow
            key={item.id}
            title={fmt.date(item.date, { day: 'numeric', month: 'short', year: 'numeric' })}
            reading={item}
            value={measured.text(kind, item.value)}
            onDelete={() => remove(item)}
          />
        ))}
      </div>
    </Sheet>
  )
}
