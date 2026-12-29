import type { NutrientCode, NutrientMap } from '@/domain/nutrients'

export interface LoggedFood {
  date: string
  name: string
  nutrients: NutrientMap
}

export interface FoodAmount {
  date: string
  name: string
  value: number
  kcal: number
}

// One nutrient of everything logged. What does not state it is left out, because unknown is not zero.
export interface Amounts {
  foods: FoodAmount[]
  /** of all food, whether it states the nutrient or not */
  energy: { date: string; kcal: number }[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function amountsOf(code: NutrientCode, logged: LoggedFood[]): Amounts {
  return {
    foods: logged.flatMap(({ date, name, nutrients }) => {
      const value = nutrients[code]
      return value === undefined ? [] : [{ date, name, value, kcal: nutrients.energy ?? 0 }]
    }),
    energy: logged.map(({ date, nutrients }) => ({ date, kcal: nutrients.energy ?? 0 })),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function amountsOn(dates: Set<string>, { foods, energy }: Amounts): Amounts {
  return {
    foods: foods.filter(({ date }) => dates.has(date)),
    energy: energy.filter(({ date }) => dates.has(date)),
  }
}
