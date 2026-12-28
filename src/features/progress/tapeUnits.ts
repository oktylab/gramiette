import type { MeasureKind } from '@/domain/body'
import { tenths } from '@/domain/numbers'
import { CM_PER_IN } from '@/domain/units'
import type { Fmt } from '@/page/format/format'

// Stored are cm, and percent for body fat.
export interface TapeUnits {
  unit: (kind: MeasureKind) => string
  toShown: (kind: MeasureKind, stored: number) => number
  toStored: (kind: MeasureKind, shown: number) => number
  text: (kind: MeasureKind, stored: number) => string
}

export function tapeUnits(unitSystem: 'metric' | 'imperial', fmt: Pick<Fmt, 'num'>): TapeUnits {
  const inInches = (kind: MeasureKind): boolean => unitSystem === 'imperial' && kind !== 'bodyFat'
  const toShown: TapeUnits['toShown'] = (kind, stored) => tenths(inInches(kind) ? stored / CM_PER_IN : stored)
  const unit = (kind: MeasureKind): string => {
    if (kind === 'bodyFat') return '%'
    return unitSystem === 'imperial' ? 'in' : 'cm'
  }
  return {
    unit,
    toShown,
    toStored: (kind, shown) => tenths(inInches(kind) ? shown * CM_PER_IN : shown),
    text: (kind, stored) => `${fmt.num(toShown(kind, stored), 1)} ${unit(kind)}`,
  }
}
