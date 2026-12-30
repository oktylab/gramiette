'use client'
import type { ReactElement } from 'react'
import { Sheet } from '@/components/ui'
import type { MeasureKind } from '@/domain/body'
import { useApp } from '@/page/app/useApp'
import { KindChart } from './KindChart'
import { ReadingRow } from './ReadingRow'
import type { Measurements } from './useMeasurements'
import { useRemoveReading } from './useRemoveReading'

interface KindSheetProps {
  kind: MeasureKind
  measured: Measurements
  onClose: () => void
}

export function KindSheet({ kind, measured, onClose }: KindSheetProps): ReactElement {
  const { t, fmt } = useApp()
  const remove = useRemoveReading()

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
            onDelete={() => remove(item, measured.text(kind, item.value))}
          />
        ))}
      </div>
    </Sheet>
  )
}
