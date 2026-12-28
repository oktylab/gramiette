import type { Fmt } from '@/page/format/format'

const DIGITS = 2

// "× 1.5", never broken in two
export function factorText(factor: number, fmt: Fmt): string {
  return `×\u00a0${fmt.num(factor, DIGITS)}`
}
