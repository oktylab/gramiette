import { clockText } from '@/page/format/clockText'
import type { Fmt } from '@/page/format/format'
import type { BarGroup } from './barGroups'

export const labelIn =
  (fmt: Fmt) =>
  (value: number, { unit }: BarGroup): string => {
    if (unit === 'seconds') return clockText(value)
    return unit === 'kg' ? fmt.num(fmt.weightValue(value), 1) : fmt.num(value, 0)
  }
