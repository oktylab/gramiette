import { isSumText, readSum } from '@/components/ui/amount/sum'

export const LOOKS = { row: 'val numf', wide: 'numf', large: 'numf large', step: 'numf step' } as const

const ROLLS: ReadonlySet<string> = new Set(['large', 'step'])

const PARTS = 1000

interface Writing {
  point: string
  decimals?: number | undefined
}

type Typed = { isNumber: false } | { isNumber: true; value: number | null }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function countedText(look: keyof typeof LOOKS, value: number | null, { point, decimals = 0 }: Writing): string {
  const text = ROLLS.has(look) ? writtenNumber(value, point) : ''
  if (!text || decimals === 0) return text
  const [whole = '', rest = ''] = text.split(point)
  return `${whole}${point}${rest.padEnd(decimals, '0')}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function typedNumber(text: string, takesSums = false): Typed {
  if (takesSums) return isSumText(text) ? { isNumber: true, value: readSum(text) } : { isNumber: false }
  const digits = text.replace(',', '.')
  if (!/^\d*\.?\d*$/.test(digits)) return { isNumber: false }
  return { isNumber: true, value: digits === '' || digits === '.' ? null : Number(digits) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function writtenNumber(value: number | null, point: string): string {
  if (value === null || Number.isNaN(value)) return ''
  return String(Math.round(value * PARTS) / PARTS).replace('.', point)
}
