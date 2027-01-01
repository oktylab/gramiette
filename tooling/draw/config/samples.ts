import type { Fixed } from '@/shared/core/fixed'
import type { MEAL_NAMES } from '@/shared/config/settings/meals'
import type { ProfileInput } from '@/shared/schemas/profile/profile'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type MealSlot = keyof typeof MEAL_NAMES

export const SAMPLE_DAYS = 30

export const SAMPLE_WORLD = { moment: '2026-06-17T14:20:00+02:00', timeZone: 'Europe/Paris', seed: 7 } as const

export const HOST = 'http://localhost'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const PERSON: Fixed<ProfileInput> = {
  locale: 'en',
  theme: 'dark',
  sex: 'male',
  birthYear: 1998,
  heightCm: 178,
  everyday: 'mixed',
  trainingDays: 3,
  settings: { onboarded: true },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const TARGETS = { energy: 1850, protein: 130, carbohydrate: 230, fat: 45, fibre: 30, water: 2400 } as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface SampleFood {
  name: string
  amount: number
  nutrients: { energy: number; protein: number; carbohydrate: number; fat: number; fibre: number }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const MENU: Fixed<Record<MealSlot, SampleFood[]>> = {
  breakfast: [
    {
      name: 'Oats, dry',
      amount: 80,
      nutrients: { energy: 379, protein: 13.2, carbohydrate: 67.7, fat: 6.5, fibre: 10.1 },
    },
    {
      name: 'Milk, half fat',
      amount: 300,
      nutrients: { energy: 47, protein: 3.4, carbohydrate: 4.8, fat: 1.6, fibre: 0 },
    },
  ],
  lunch: [
    {
      name: 'Chicken breast, grilled',
      amount: 180,
      nutrients: { energy: 165, protein: 31, carbohydrate: 0, fat: 3.6, fibre: 0 },
    },
    {
      name: 'Rice, cooked',
      amount: 250,
      nutrients: { energy: 130, protein: 2.7, carbohydrate: 28, fat: 0.3, fibre: 0.4 },
    },
  ],
  dinner: [
    {
      name: 'Lentil soup with vegetables and olive oil',
      amount: 450,
      nutrients: { energy: 78, protein: 4.6, carbohydrate: 10.8, fat: 2, fibre: 3.1 },
    },
    {
      name: 'Bread, wholemeal',
      amount: 120,
      nutrients: { energy: 247, protein: 13, carbohydrate: 41, fat: 3.4, fibre: 7 },
    },
  ],
  snacks: [
    {
      name: 'Yoghurt, plain',
      amount: 200,
      nutrients: { energy: 61, protein: 3.5, carbohydrate: 4.7, fat: 3.3, fibre: 0 },
    },
  ],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const RECIPES = [
  {
    name: 'Chicken and rice',
    servings: 3,
    parts: [
      { of: 'Chicken breast, grilled', amount: 450 },
      { of: 'Rice, cooked', amount: 540 },
    ],
  },
  {
    name: 'Usual breakfast',
    servings: 1,
    split: true,
    parts: [
      { of: 'Oats, dry', amount: 60 },
      { of: 'Milk, half fat', amount: 200 },
    ],
  },
] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const WALKS: Fixed<{ ago: number; share?: number; faster?: number; hour?: number }[]> = [
  { ago: 16, share: 0.5 },
  { ago: 12, faster: 2 },
  { ago: 9, share: 0.8 },
  { ago: 6, faster: 3.4 },
  { ago: 4, share: 0.6 },
  { ago: 1 },
  { ago: 0, share: 0.7, hour: 8 },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const WALK = { metresPerSecond: 1.35, metresBetweenFixes: 8, startsAt: 18, metresPerDegree: 111_320 } as const
