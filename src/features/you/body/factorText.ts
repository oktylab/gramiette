import type { Fmt } from '@/page/format/makeFormat'

const DIGITS = 2

export function factorText(factor: number, fmt: Fmt): string {
  return `×\u00a0${fmt.num(factor, DIGITS)}`
}
