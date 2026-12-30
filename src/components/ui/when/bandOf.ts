// Which part of the band between the two chosen days a day is; none for one outside, or when both are one day.
export function bandOf(date: string, from: string, to: string): 'first' | 'between' | 'last' | undefined {
  if (from >= to || date < from || date > to) return undefined
  if (date === from) return 'first'
  return date === to ? 'last' : 'between'
}
