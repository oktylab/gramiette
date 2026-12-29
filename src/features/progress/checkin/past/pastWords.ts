import type { CheckIn } from '@/contracts/checkIns'
import { VERDICTS } from '@/domain/energy'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In the words of today. One that a later version dropped is shown as it was stored.
export function pastTitle({ verdict }: CheckIn, t: T): string {
  const known = VERDICTS.find((one) => one === verdict)
  return known ? t(`progress.verdict.${known}`) : `progress.verdict.${verdict}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "2100 → 1950", or the one number that stayed.
export function decidedText({ previous, applied }: CheckIn, fmt: Pick<Fmt, 'energyNum'>): string {
  const kcal = (energy: number | undefined): string => (energy === undefined ? '?' : fmt.energyNum(energy))
  if (!applied || applied.energy === previous.energy) return kcal(previous.energy)
  return `${kcal(previous.energy)} → ${kcal(applied.energy)}`
}
