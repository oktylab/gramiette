import type { DrinkKind } from '@/config/drinks'

const CODES = ['energy', 'sugars', 'caffeine', 'alcohol'] as const

const SHOWN_FROM = 0.5

interface DrinkFact {
  code: (typeof CODES)[number]
  value: number
}

export function factsOf({ per100 }: DrinkKind, ml: number): DrinkFact[] {
  return CODES.map((code) => ({ code, value: ((per100[code] ?? 0) * ml) / 100 })).filter(
    ({ value }) => value >= SHOWN_FROM,
  )
}
