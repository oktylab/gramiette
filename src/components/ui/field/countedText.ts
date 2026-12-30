import { type LOOKS, ROLLS } from './NumberField.const'
import { writtenNumber } from './typedNumber'

interface Writing {
  /** the sign of the language before the decimals */
  point: string
  decimals?: number | undefined
}

// What the counter over a field says, with so many decimals at least: 95.0 beside 95.5. Empty where there is no counter.
export function countedText(look: keyof typeof LOOKS, value: number | null, { point, decimals = 0 }: Writing): string {
  const text = ROLLS.has(look) ? writtenNumber(value, point) : ''
  if (!text || decimals === 0) return text
  const [whole = '', rest = ''] = text.split(point)
  return `${whole}${point}${rest.padEnd(decimals, '0')}`
}
