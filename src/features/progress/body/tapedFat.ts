import type { ReadyEnergy } from '@/contracts/energy'
import type { Measurements } from '@/features/progress/data/useMeasurements'
import type { User } from '@/contracts/profile'
import { fatFromTape } from '@/rules/body/tape'

// The error of the tape method, in points of body fat.
const TAPE_SD = 4

export function tapedFat({ latest }: Measurements, person: User): ReadyEnergy['body']['fat'] | null {
  const pct = fatFromTape(person, {
    neckCm: latest('neck')?.value,
    waistCm: latest('waist')?.value,
    hipsCm: latest('hips')?.value,
  })
  return pct === null ? null : { pct, source: 'tape', sd: TAPE_SD }
}
