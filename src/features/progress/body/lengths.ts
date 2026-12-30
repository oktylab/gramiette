import type { ReadyEnergy } from '@/contracts/energy'
import type { User } from '@/contracts/profile'
import { MEASURE_KINDS, type MeasureKind } from '@/domain/body'
import { tenths } from '@/domain/numbers'
import { CM_PER_IN } from '@/domain/units'
import type { Fmt } from '@/page/format/makeFormat'
import { fatFromTape } from '@/rules/body/tape'
import type { Measurements, TapeUnits } from './useMeasurements'

const TAPE_SD = 4

export const LENGTHS = MEASURE_KINDS.filter((kind) => kind !== 'bodyFat')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tapedFat({ latest }: Measurements, person: User): ReadyEnergy['body']['fat'] | null {
  const pct = fatFromTape(person, {
    neckCm: latest('neck')?.value,
    waistCm: latest('waist')?.value,
    hipsCm: latest('hips')?.value,
  })
  return pct === null ? null : { pct, source: 'tape', sd: TAPE_SD }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
