import type { SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { SETUP_FIELDS } from '@/frontend/features/setup/config/setup'
import { type BodyRange, bodyRanges } from '@/frontend/utils/body/bodyRanges'
import { type BodyRuler, heightRuler } from '@/frontend/utils/body/bodyHeightText'
import { leastHealthyKg } from '@/shared/calculations/energy/lowWeight'
import { PACE } from '@/shared/config/energy/pace'
import { kgToLb, lbToKg } from '@/shared/utils/units'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function setupRuler(
  step: keyof typeof SETUP_FIELDS,
  draft: SetupDraft,
  isImperial: boolean,
  onChange: (value: number) => void,
): BodyRuler {
  const ranges = bodyRanges()
  if (step === 'birth') {
    const { min, max } = ranges.birthYear
    return { value: draft.birthYear ?? min, min, max, step: 1, show: String, onChange }
  }
  if (step === 'height') return heightRuler(draft.heightCm ?? ranges.heightCm.min, isImperial, onChange)
  const { min, max } = step === 'target' ? targetRange(draft) : ranges.weightKg
  const kg = draft[SETUP_FIELDS[step]] ?? ranges.weightKg.min
  const inUnit = (one: number): number => (isImperial ? kgToLb(one) : one)
  const mark = isImperial ? 1 : 0.5
  return {
    value: inUnit(kg),
    min: Math.ceil(inUnit(min) / mark) * mark,
    max: Math.floor(inUnit(max) / mark) * mark,
    step: mark,
    show: String,
    onChange: (next) => onChange(isImperial ? lbToKg(next) : next),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function targetRange({ goal, weightKg, heightCm }: SetupDraft): BodyRange {
  const ranges = bodyRanges()
  const now = weightKg ?? ranges.weightKg.min
  if (goal === 'gain') return { min: now + PACE.sameKg, max: ranges.weightKg.max }
  const most = now - PACE.sameKg
  const least = Math.max(ranges.weightKg.min, leastHealthyKg(heightCm ?? ranges.heightCm.min))
  return { min: Math.min(least, most - 1), max: most }
}
