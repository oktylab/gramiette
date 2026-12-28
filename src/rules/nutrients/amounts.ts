import { type NutrientCode, type NutrientMap } from '@/domain/nutrients'
import { type LabelRow, towardsNeed } from './forms'

export interface LoggedFood {
  date: string
  name: string
  nutrients: NutrientMap
}

export interface LoggedDose {
  date: string
  nutrients: NutrientMap
  snapshot: { name: string; ingredients: LabelRow[] }
}

export interface Logged {
  foods: LoggedFood[]
  doses: LoggedDose[]
}

export interface FoodAmount {
  date: string
  name: string
  value: number
  kcal: number
}

export interface DoseAmount {
  date: string
  name: string
  /** what counts towards the target: folic acid as dietary folate equivalents */
  value: number
  /** as the label has it */
  stated: number
  label: LabelRow[]
}

// One nutrient of everything logged. What does not state it is left out, because unknown is not zero.
export interface Amounts {
  foods: FoodAmount[]
  doses: DoseAmount[]
  /** of all food, whether it states the nutrient or not */
  energy: { date: string; kcal: number }[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function amountsOf(code: NutrientCode, { foods, doses }: Logged): Amounts {
  return {
    foods: foods.flatMap(({ date, name, nutrients }) => {
      const value = nutrients[code]
      return value === undefined ? [] : [{ date, name, value, kcal: nutrients.energy ?? 0 }]
    }),
    doses: doses.flatMap(({ date, nutrients, snapshot }) => {
      const stated = nutrients[code]
      if (stated === undefined) return []
      const label = snapshot.ingredients
      return [{ date, name: snapshot.name, value: towardsNeed(label, code, stated), stated, label }]
    }),
    energy: foods.map(({ date, nutrients }) => ({ date, kcal: nutrients.energy ?? 0 })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function amountsOn(dates: Set<string>, { foods, doses, energy }: Amounts): Amounts {
  return {
    foods: foods.filter(({ date }) => dates.has(date)),
    doses: doses.filter(({ date }) => dates.has(date)),
    energy: energy.filter(({ date }) => dates.has(date)),
  }
}
