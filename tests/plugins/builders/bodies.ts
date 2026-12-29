// Bodies whose numbers are worked out by hand in the tests of the energy rules.
import type { Person } from '@/rules/energy/burn'

export const MAN: Person = {
  sex: 'male',
  age: 30,
  heightCm: 180,
  weightKg: 80,
  everyday: 'sitting',
  trainingDays: 0,
}

export const WOMAN: Person = { ...MAN, sex: 'female', heightCm: 165, weightKg: 60 }

// 20 kg of fat: 6832 kcal in a kg. Losing 0.4 kg a week asks for 390 kcal a day, / 0.76 = 514 less to eat
export const MEASURED_MAN: Person = { ...MAN, measured: { bodyFatPct: 25 } }

// 950 + 1150 - 125 + 5 = 1980 kcal at rest, x 1.5 = 2970
export const HEAVY_MAN: Person = { ...MAN, age: 25, heightCm: 184, weightKg: 95 }

// 1801.5 kcal at rest, x (1.6 + 3 x 0.02) = 2991
export const TRAINING_MAN = {
  sex: 'male',
  age: 28,
  heightCm: 178,
  weightKg: 82.4,
  everyday: 'mixed',
  trainingDays: 3,
} as const satisfies Person
