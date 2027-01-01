import { ADD_BARS, ADD_CODE } from '@/frontend/features/add/config/add'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Bars {
  width: number
  typed: string
  open: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function addBars(digits: string, isShort = false): Bars {
  const { turned: patterns, edge, middle, sample } = ADD_BARS
  const known = digits.slice(0, isShort ? ADD_CODE.short : ADD_CODE.whole)
  const all = known + (isShort ? '' : sample.slice(known.length))
  const turned = isShort ? 'LLLL' : (patterns[Number(all[0])] ?? '')
  const drawn = isShort ? all : all.slice(1)
  const half = drawn.length / 2
  const typedCount = known.length - (isShort ? 0 : 1)
  const parts = [
    { strips: edge, isTyped: true },
    ...Array.from(drawn, (digit, i) => ({
      strips: (i === half ? middle : '') + stripsOf(Number(digit), i < half ? (turned[i] ?? 'L') : 'R'),
      isTyped: i < typedCount,
    })),
    { strips: edge, isTyped: true },
  ]
  const bars: Bars = { width: 0, typed: '', open: '' }
  for (const { strips, isTyped } of parts) {
    for (const { 0: run, index } of strips.matchAll(/1+/g))
      bars[isTyped ? 'typed' : 'open'] += `M${bars.width + index} 0h${run.length}v1h-${run.length}z`
    bars.width += strips.length
  }
  return bars
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stripsOf(digit: number, half: string): string {
  const left = ADD_BARS.left[digit] ?? ''
  if (half === 'L') return left
  const right = Array.from(left, (strip) => (strip === '1' ? '0' : '1'))
  return (half === 'G' ? right.toReversed() : right).join('')
}
