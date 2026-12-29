import { useMemo } from 'react'
import { type Reading, readings } from '@/contracts/readings'
import { MEASURE_KINDS, type MeasureKind } from '@/domain/body'
import { addDays } from '@/domain/days'
import type { ApiError } from '@/page/api/ApiError'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { type TapeUnits, tapeUnits } from './tapeUnits'

// As far back as one question to the engine may go.
const DAYS_BACK = 730

export type Measurement = Reading & { kind: MeasureKind }

export interface Measurements extends TapeUnits {
  loaded: boolean
  error: ApiError | null
  reload: () => Promise<void>
  /** the oldest first */
  of: (kind: MeasureKind) => Measurement[]
  latest: (kind: MeasureKind) => Measurement | undefined
}

export function useMeasurements(): Measurements {
  const { fmt, user } = useApp()
  const today = localISO()
  const { data, error, reload } = useAnswer(readings.list, {
    query: { from: addDays(today, -DAYS_BACK), to: today },
  })
  const byKind = useMemo(() => {
    const items = data?.items ?? []
    return new Map(MEASURE_KINDS.map((kind) => [kind, items.filter((item): item is Measurement => item.kind === kind)]))
  }, [data])
  return {
    ...tapeUnits(user.unitSystem, fmt),
    loaded: data !== undefined,
    error,
    reload,
    of: (kind) => byKind.get(kind) ?? [],
    latest: (kind) => byKind.get(kind)?.at(-1),
  }
}
