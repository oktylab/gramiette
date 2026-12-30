import type { Person } from '@/rules/energy/burn/person'

export const MAN: Person = {
  sex: 'male',
  age: 30,
  heightCm: 180,
  weightKg: 80,
  everyday: 'sitting',
  trainingDays: 0,
}

export const WOMAN: Person = { ...MAN, sex: 'female', heightCm: 165, weightKg: 60 }

export const MEASURED_MAN: Person = { ...MAN, measured: { bodyFatPct: 25 } }

export const HEAVY_MAN: Person = { ...MAN, age: 25, heightCm: 184, weightKg: 95 }

export const TRAINING_MAN = {
  sex: 'male',
  age: 28,
  heightCm: 178,
  weightKg: 82.4,
  everyday: 'mixed',
  trainingDays: 3,
} as const satisfies Person
