import { hundredths, tenths } from '@/domain/numbers'
import type { Sex } from '@/domain/person'
import { type Body, navyBodyFat } from '@/rules/energy/body'

// Above this a slip of the tape is likelier than the body.
const MOST_PCT = 60

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Percent of body fat for the page of measurements, which shows it as an estimate: the method is good to 3 or 4 points.
// The equations are made for men and for women, so for anybody else there is none here.
export function fatFromTape(
  { sex, heightCm }: { sex: Sex | null; heightCm: number | null },
  tape: Pick<NonNullable<Body['measured']>, 'neckCm' | 'waistCm' | 'hipsCm'>,
): number | null {
  if (!heightCm || !sex || sex === 'other') return null
  const pct = navyBodyFat(sex, heightCm, tape)
  return pct !== null && pct <= MOST_PCT ? tenths(pct) : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The waist as a share of the height; the usual advice is to stay below a half.
export function waistToHeight(waistCm: number, heightCm: number | null): number | null {
  return heightCm && waistCm ? hundredths(waistCm / heightCm) : null
}
