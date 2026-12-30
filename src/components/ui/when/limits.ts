export interface Limits {
  min?: string | undefined
  max?: string | undefined
}

export const isWithin = (date: string, { min, max }: Limits): boolean => (!min || date >= min) && (!max || date <= max)
