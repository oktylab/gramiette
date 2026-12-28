// Of what is known; null when nothing is.
export function mean(values: (number | null | undefined)[]): number | null {
  const known = values.filter((value) => typeof value === 'number')
  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null
}
