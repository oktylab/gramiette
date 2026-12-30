// Every digit in seven strips, 1 is black, as the left half of an EAN writes it.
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
// How the six left digits are written says what the first digit is, which has no strips of its own.
const TURNED = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
const [EDGE, MIDDLE] = ['101', '01010']
// Stands in for what is not typed yet.
const ANY = '5901234123457'
const [LONG, SHORT] = [13, 8]

export interface Bars {
  /** strips across */
  width: number
  /** SVG paths, one strip high */
  typed: string
  open: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The strips of an EAN-13 of which so many digits are known, or of a whole EAN-8 (GS1 General Specifications, 5.2).
export function barsOf(digits: string, isShort = false): Bars {
  const known = digits.slice(0, isShort ? SHORT : LONG)
  const all = known + (isShort ? '' : ANY.slice(known.length))
  const turned = isShort ? 'LLLL' : (TURNED[Number(all[0])] ?? '')
  const drawn = isShort ? all : all.slice(1)
  const half = drawn.length / 2
  // the first digit of an EAN-13 is only in the way the next six are written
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
// The right half swaps black and white; a turned digit is that one read backwards.
function stripsOf(digit: number, half: string): string {
  const left = LEFT[digit] ?? ''
  if (half === 'L') return left
  const right = Array.from(left, (strip) => (strip === '1' ? '0' : '1'))
  return (half === 'G' ? right.toReversed() : right).join('')
}
