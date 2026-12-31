import type { MeasureKind } from '@/shared/enums/body'
import type { Reading } from '@/shared/schemas/body/readings'
import { tenths } from '@/shared/utils/numbers'
import { cmToInches, inchesToCm } from '@/shared/utils/units'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type BodyMeasurement = Reading & { kind: MeasureKind }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface BodyTapeUnits {
  unit: (kind: MeasureKind) => string
  toShown: (kind: MeasureKind, stored: number) => number
  toStored: (kind: MeasureKind, shown: number) => number
  text: (kind: MeasureKind, stored: number) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bodyTapeUnits(unitSystem: 'metric' | 'imperial', fmt: Pick<FormatFmt, 'num'>): BodyTapeUnits {
  const inInches = (kind: MeasureKind): boolean => unitSystem === 'imperial' && kind !== 'bodyFat'
  const toShown: BodyTapeUnits['toShown'] = (kind, stored) => tenths(inInches(kind) ? cmToInches(stored) : stored)
  const unit = (kind: MeasureKind): string => {
    if (kind === 'bodyFat') return '%'
    return unitSystem === 'imperial' ? 'in' : 'cm'
  }
  return {
    unit,
    toShown,
    toStored: (kind, shown) => tenths(inInches(kind) ? inchesToCm(shown) : shown),
    text: (kind, stored) => `${fmt.num(toShown(kind, stored), 1)} ${unit(kind)}`,
  }
}
