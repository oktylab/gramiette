const LEFT = [
  '0001101',
  '0011001',
  '0010011',
  '0111101',
  '0100011',
  '0110001',
  '0101111',
  '0111011',
  '0110111',
  '0001011',
]

const TURNED = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']

const [EDGE, MIDDLE] = ['101', '01010']

const ANY = '5901234123457'

const [LONG, SHORT] = [13, 8]

interface Bars {
  width: number
  typed: string
  open: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function barsOf(digits: string, isShort = false): Bars {
  const known = digits.slice(0, isShort ? SHORT : LONG)
  const all = known + (isShort ? '' : ANY.slice(known.length))
  const turned = isShort ? 'LLLL' : (TURNED[Number(all[0])] ?? '')
  const drawn = isShort ? all : all.slice(1)
  const half = drawn.length / 2
  const typedCount = known.length - (isShort ? 0 : 1)
  const parts = [
    { strips: EDGE, isTyped: true },
    ...Array.from(drawn, (digit, i) => ({
      strips: (i === half ? MIDDLE : '') + stripsOf(Number(digit), i < half ? (turned[i] ?? 'L') : 'R'),
      isTyped: i < typedCount,
    })),
    { strips: EDGE, isTyped: true },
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
  const left = LEFT[digit] ?? ''
  if (half === 'L') return left
  const right = Array.from(left, (strip) => (strip === '1' ? '0' : '1'))
  return (half === 'G' ? right.toReversed() : right).join('')
}
