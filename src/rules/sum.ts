const FRACTIONS: Record<string, string> = {
  '½': '(1/2)',
  '⅓': '(1/3)',
  '⅔': '(2/3)',
  '¼': '(1/4)',
  '¾': '(3/4)',
  '⅛': '(1/8)',
}
const SIGNS: Record<string, string> = {
  '−': '-',
  '–': '-',
  '×': '*',
  x: '*',
  X: '*',
  '·': '*',
  '÷': '/',
  ':': '/',
  ',': '.',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In the spelling of the reader; "1½" becomes "(1+(1/2))".
function normalise(text: string): string {
  return text
    .replace(/(\d)\s*([½⅓⅔¼¾⅛])/g, (_, d: string, f: string) => `(${d}+${FRACTIONS[f] ?? ''})`)
    .replace(/[½⅓⅔¼¾⅛]/g, (f) => FRACTIONS[f] ?? '')
    .replace(/[−–×xX·÷:,]/g, (c) => SIGNS[c] ?? c)
    .replace(/[\s\u00a0\u202f]/g, '')
}

// Longer than anyone types; also keeps a pasted pile of brackets from running the reader out of stack.
const MAX = 80

// Anything else is refused while typing.
export const isSumText = (text: string): boolean =>
  text.length <= MAX && /^[\d.,+\-−–*×xX·/÷:()\s\u00a0\u202f½⅓⅔¼¾⅛]*$/.test(text)

// More than a plain number.
export const isSum = (text: string): boolean => /[+\-*/(]/.test(normalise(text).replace(/^-/, ''))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Written by hand, because eval would run anything. A sum still being typed counts as far as it goes: "145+" is 145 and
// "2×(3+4" is 14. Null when it cannot be read.
export function readSum(text: string): number | null {
  if (text.length > MAX) return null
  const s = normalise(text).replace(/[+\-*/(.]+$/, '')
  if (!s) return null
  let i = 0

  // NaN for what cannot be read, which then stays NaN to the end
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
  return i < s.length || !Number.isFinite(value) ? null : Math.round(value * 1000) / 1000
}
