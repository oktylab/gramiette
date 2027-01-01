import type { BodyMeasurements } from '@/frontend/hooks/body/useBodyMeasurements'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { User } from '@/shared/schemas/profile/profile'
import { hundredths, tenths } from '@/shared/utils/numbers'
import type { Sex } from '@/shared/enums/person'
import { navyBodyFat } from '@/shared/calculations/body/composition'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fatFromTape(
  { sex, heightCm }: { sex: Sex | null; heightCm: number | null },
  tape: Parameters<typeof navyBodyFat>[2],
): number | null {
  if (!heightCm || !sex || sex === 'other') return null
  const pct = navyBodyFat(sex, heightCm, tape)
  return pct !== null && pct <= 60 ? tenths(pct) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function waistToHeight(waistCm: number, heightCm: number | null): number | null {
  return heightCm && waistCm ? hundredths(waistCm / heightCm) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function knownFat({ latest }: BodyMeasurements, person: User): ReadyEnergy['body']['fat'] | null {
  const measured = latest('bodyFat')
  if (measured) return { pct: measured.value, source: 'measured', sd: 3 }
  const pct = fatFromTape(person, {
    neckCm: latest('neck')?.value,
    waistCm: latest('waist')?.value,
    hipsCm: latest('hips')?.value,
  })
  return pct === null ? null : { pct, source: 'tape', sd: 4 }
}
