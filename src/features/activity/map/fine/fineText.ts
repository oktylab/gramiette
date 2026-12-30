import type { FineAmount } from '@/config/mapFine'
import type { T } from '@/i18n'
import type { Fmt } from '@/page/format/format'

const WINDS = 8

// An amount as the sheet says it.
export function fineText(
  { unit, step, max, isEndless }: FineAmount,
  value: number,
  fmt: Pick<Fmt, 'num'>,
  t: T,
): string {
  if (isEndless && value >= max) return t('act.map.fine.all')
  const said = fmt.num(value, Number.isInteger(step) ? 0 : 1)
  if (unit === 'compass') return t('act.map.fine.compass').split(' ')[Math.round((value * WINDS) / 360) % WINDS] ?? said
  const turned = `${said}°`
  return {
    percent: `${said}\u00a0%`,
    degrees: turned,
    hue: turned,
    times: `${said}×`,
    px: `${said}\u00a0px`,
    plain: said,
  }[unit]
}
