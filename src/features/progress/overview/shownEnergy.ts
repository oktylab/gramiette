import type { Fmt } from '@/page/format/format'

// For a value that is already in the person's unit.
export function shownEnergy(value: number, fmt: Pick<Fmt, 'num' | 'energyUnit'>): string {
  return `${fmt.num(Math.round(value), 0)} ${fmt.energyUnit}`
}
