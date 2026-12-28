type Place = (value: number) => number
export type Values = (number | null)[]

const ROUND_PX = 4

const px = (value: number): string => value.toFixed(1)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Through the known values: a day without one is bridged, not dropped to zero.
export function linePath(values: Values, x: Place, y: Place): string {
  const points = values.flatMap((value, i) => (value === null ? [] : [`${px(x(i))} ${px(y(value))}`]))
  return points.length ? `M${points.join('L')}` : ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The area between two lines, where both are known.
export function bandPath(low: Values, high: Values, x: Place, y: Place): string {
  const known = low.flatMap((bottom, i) => {
    const top = high[i] ?? null
    return bottom === null || top === null ? [] : [{ at: px(x(i)), bottom: px(y(bottom)), top: px(y(top)) }]
  })
  if (known.length < 2) return ''
  const there = known.map(({ at, top }) => `${at} ${top}`)
  const back = known.map(({ at, bottom }) => `${at} ${bottom}`).reverse()
  return `M${[...there, ...back].join('L')}Z`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A column with a round top that stands square on the baseline.
export function barPath(left: number, width: number, top: number, bottom: number): string {
  const height = bottom - top
  if (height <= 0) return ''
  const round = Math.min(ROUND_PX, width / 2, height)
  const right = left + width
  const up = `V${px(top + round)}Q${px(left)} ${px(top)} ${px(left + round)} ${px(top)}`
  const down = `H${px(right - round)}Q${px(right)} ${px(top)} ${px(right)} ${px(top + round)}V${px(bottom)}`
  return `M${px(left)} ${px(bottom)}${up}${down}Z`
}
