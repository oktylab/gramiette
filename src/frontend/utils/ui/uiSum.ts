import { thousandths } from '@/shared/utils/numbers'
import { UI_SUM } from '@/frontend/config/ui/uiSum'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const isSumText = (text: string): boolean =>
  text.length <= UI_SUM.mostLetters && /^[\d.,+\-−–*×xX·/÷:()\s\u00a0\u202f½⅓⅔¼¾⅛]*$/.test(text)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const isSum = (text: string): boolean => /[+\-*/(]/.test(normalise(text).replace(/^-/, ''))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function readSum(text: string): number | null {
  if (text.length > UI_SUM.mostLetters) return null
  const s = normalise(text).replace(/[+\-*/(.]+$/, '')
  if (!s) return null
  let i = 0

  function atom(): number {
    if (s[i] === '-') {
      i++
      return -atom()
    }
    if (s[i] === '+') {
      i++
      return atom()
    }
    if (s[i] === '(') {
      i++
      const value = sum()
      if (i < s.length && s[i] !== ')') return NaN
      i++
      return value
    }
    const figure = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i))?.[0]
    i += figure?.length ?? 0
    return Number(figure)
  }

  function product(): number {
    let value = atom()
    while (s[i] === '*' || s[i] === '/' || s[i] === '(') {
      const divides = s[i] === '/'
      if (s[i] !== '(') i++
      const next = atom()
      value = divides ? value / next : value * next
    }
    return value
  }

  function sum(): number {
    let value = product()
    while (s[i] === '+' || s[i] === '-') value += s[i++] === '+' ? product() : -product()
    return value
  }

  const value = sum()
  return i < s.length || !Number.isFinite(value) ? null : thousandths(value)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function normalise(text: string): string {
  return text
    .replace(/(\d)\s*([½⅓⅔¼¾⅛])/g, (_, d: string, f: string) => `(${d}+${UI_SUM.fractions[f] ?? ''})`)
    .replace(/[½⅓⅔¼¾⅛]/g, (f) => UI_SUM.fractions[f] ?? '')
    .replace(/[−–×xX·÷:,]/g, (c) => UI_SUM.signs[c] ?? c)
    .replace(/[\s\u00a0\u202f]/g, '')
}
