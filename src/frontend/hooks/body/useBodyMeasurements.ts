import { useSuspenseQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { BODY_HISTORY } from '@/frontend/config/body'
import { MEASURE_KINDS, type MeasureKind } from '@/shared/enums/body'
import { addDays } from '@/shared/utils/days'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { type BodyMeasurement, type BodyTapeUnits, bodyTapeUnits } from '@/frontend/utils/body/bodyTapeUnits'
import { bodyQueries } from '@/frontend/queries/bodyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface BodyMeasurements extends BodyTapeUnits {
  of: (kind: MeasureKind) => BodyMeasurement[]
  latest: (kind: MeasureKind) => BodyMeasurement | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useBodyMeasurements(): BodyMeasurements {
  const { fmt, user } = useApp()
  const today = clockCalendar.localISO()
  const {
    data: { items },
  } = useSuspenseQuery(bodyQueries.readings({ from: addDays(today, -BODY_HISTORY.daysBack), to: today }))
  const byKind = useMemo(() => {
    return new Map(
      MEASURE_KINDS.map((kind) => [kind, items.filter((item): item is BodyMeasurement => item.kind === kind)]),
    )
  }, [items])
  return {
    ...bodyTapeUnits(user.unitSystem, fmt),
    of: (kind) => byKind.get(kind) ?? [],
    latest: (kind) => byKind.get(kind)?.at(-1),
  }
}
