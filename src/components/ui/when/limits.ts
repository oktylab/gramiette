export interface Limits {
  min?: string | undefined
  max?: string | undefined
}

export function bandOf(date: string, from: string, to: string): 'first' | 'between' | 'last' | undefined {
  if (from >= to || date < from || date > to) return undefined
  if (date === from) return 'first'
  return date === to ? 'last' : 'between'
}

export const isWithin = (date: string, { min, max }: Limits): boolean => (!min || date >= min) && (!max || date <= max)
