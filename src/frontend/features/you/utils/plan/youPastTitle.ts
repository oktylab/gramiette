import type { CheckIn } from '@/shared/schemas/energy/checkIns'
import { VERDICTS } from '@/shared/enums/energy'
import type { T } from '@/shared/i18n/language/translator'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pastTitle({ verdict }: CheckIn, t: T): string {
  const known = VERDICTS.find((one) => one === verdict)
  return known ? t(`progress.verdict.${known}`) : `progress.verdict.${verdict}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function decidedText({ previous, applied }: CheckIn, fmt: Pick<FormatFmt, 'energyNum'>): string {
  const kcal = (energy: number | undefined): string => (energy === undefined ? '?' : fmt.energyNum(energy))
  if (!applied || applied.energy === previous.energy) return kcal(previous.energy)
  return `${kcal(previous.energy)} → ${kcal(applied.energy)}`
}
