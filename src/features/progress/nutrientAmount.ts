import type { Fmt } from '@/page/format/format'

export function nutrientAmount(value: number, unit: string, fmt: Pick<Fmt, 'num'>): string {
  return `${fmt.num(value, value < 10 ? 1 : 0)} ${unit}`
}
