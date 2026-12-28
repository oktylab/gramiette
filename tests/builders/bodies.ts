// Two bodies whose numbers are worked out by hand in the tests of the energy rules.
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
