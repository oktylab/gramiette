import type { NutrientCode, NutrientMap } from '@/domain/nutrients'

export interface LoggedFood {
  date: string
  name: string
  nutrients: NutrientMap
}

interface FoodAmount {
  date: string
  name: string
  value: number
  kcal: number
}

export interface Amounts {
  foods: FoodAmount[]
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
