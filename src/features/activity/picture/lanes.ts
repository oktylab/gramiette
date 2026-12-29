interface Water {
  left: number
  right: number
  top: number
  /** px between two lengths */
  step: number
}

// The lengths as one line that turns at each end.
export function lanes(count: number, { left, right, top, step }: Water): string {
  if (count <= 0) return ''
  const turn = step / 2
  const [near, far] = [left + turn, right - turn]
  const y = (i: number): string => (top + i * step).toFixed(1)
  const lengths = Array.from({ length: count }, (_, i) => {
    const end = i % 2 ? near : far
    const bend = `A${turn.toFixed(1)} ${turn.toFixed(1)} 0 0 ${i % 2 ? 0 : 1} ${end} ${y(i + 1)}`
    return `H${end}${i < count - 1 ? bend : ''}`
  })
  return `M${near} ${y(0)}${lengths.join('')}`
}
