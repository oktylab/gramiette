import { useMemo } from 'react'
import { WEIGHTS_DAYS_BACK } from '@/config/body'
import { type Reading, readings } from '@/contracts/readings'
import { MEASURE_KINDS, type MeasureKind } from '@/domain/body'
import { addDays } from '@/domain/days'
import { useData } from '@/page/api/useData'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { tapeUnits } from './lengths'

export type Measurement = Reading & { kind: MeasureKind }

export interface Measurements extends TapeUnits {
  of: (kind: MeasureKind) => Measurement[]
  latest: (kind: MeasureKind) => Measurement | undefined
}

export interface TapeUnits {
  unit: (kind: MeasureKind) => string
  toShown: (kind: MeasureKind, stored: number) => number
  toStored: (kind: MeasureKind, shown: number) => number
  text: (kind: MeasureKind, stored: number) => string
}

export function useMeasurements(): Measurements {
  const { fmt, user } = useApp()
  const today = localISO()
  const { items } = useData(readings.list, {
    query: { from: addDays(today, -WEIGHTS_DAYS_BACK), to: today },
  })
  const byKind = useMemo(() => {
    return new Map(MEASURE_KINDS.map((kind) => [kind, items.filter((item): item is Measurement => item.kind === kind)]))
  }, [items])
  return {
    ...tapeUnits(user.unitSystem, fmt),
    of: (kind) => byKind.get(kind) ?? [],
    latest: (kind) => byKind.get(kind)?.at(-1),
  }
}
