import type { Fmt } from '@/page/format/format'

export function nutrientAmount(value: number, unit: string, fmt: Pick<Fmt, 'amount'>): string {
  return `${fmt.amount(value)} ${unit}`
}
