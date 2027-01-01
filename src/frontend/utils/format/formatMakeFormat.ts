import { weekdaysFrom, weekOf, type WeekStart } from '@/shared/utils/weeks'
import { MASS_UNITS, VOLUME_UNITS } from '@/shared/config/system/units'
import { intlLocale } from '@/shared/utils/locales'
import type { NutrientCode } from '@/shared/enums/nutrients'
import { unitOfNutrient } from '@/shared/calculations/nutrients/nutrientMap'
import { kcalToKj, kgToLb } from '@/shared/utils/units'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FormatPrefs {
  locale: string
  energyUnit: 'kcal' | 'kj'
  unitSystem: 'metric' | 'imperial'
  weekStart?: WeekStart
  glasses?: readonly [small: number | null, large: number | null]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FormatFmt {
  num: (value: number, digits?: number, least?: number) => string
  amount: (value: number) => string
  energyUnit: 'kJ' | 'kcal'
  energyValue: (kcal: number) => number
  energy: (kcal: number) => string
  energyNum: (kcal: number) => string
  nutrient: (code: NutrientCode, amount: number) => string
  grams: (amount: number, unit?: 'g' | 'ml') => string
  volume: (ml: number) => string
  litres: (ml: number, digits?: number) => string
  volumeUnit: 'fl oz' | 'ml'
  toMl: (typed: number) => number
  fromMl: (ml: number) => number
  glasses: number[]
  weight: (kg: number) => string
  weightValue: (kg: number) => number
  weightUnit: 'lb' | 'kg'
  weekdays: number[]
  weekOf: (date: string) => string
  date: (date: string, options?: Intl.DateTimeFormatOptions) => string
  time: (moment: Date | string) => string
  clock: (hours: string) => string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Num = FormatFmt['num']

type Amounts = Pick<FormatFmt, 'grams' | 'volume' | 'litres' | 'volumeUnit' | 'toMl' | 'fromMl'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function makeFormat(prefs: FormatPrefs): FormatFmt {
  const { locale, energyUnit, unitSystem } = prefs
  const isImperial = unitSystem === 'imperial'
  const num = numberFormat(locale)
  const energy = energyFormat(energyUnit, num)
  return {
    num,
    amount: (value) => amountOf(num, value),
    ...energy,
    nutrient: (code, amount) => (code === 'energy' ? energy.energy(amount) : `${num(amount)} ${unitOfNutrient(code)}`),
    ...(isImperial ? imperialAmounts(num) : metricAmounts(num)),
    glasses: glassesOf(prefs),
    ...weightFormat(isImperial, num),
    ...dayFormat(prefs),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function usualGlasses(unitSystem: FormatPrefs['unitSystem']): [small: number, large: number] {
  return unitSystem === 'imperial'
    ? [Math.round(8 * VOLUME_UNITS.fl_oz), Math.round(16 * VOLUME_UNITS.fl_oz)]
    : [250, 500]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function numberFormat(locale: string): Num {
  const made = new Map<string, Intl.NumberFormat>()
  return (value, most = digitsFor(value), least = 0) => {
    const key = `${most}:${least}`
    const format =
      made.get(key) ??
      new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: most, minimumFractionDigits: least })
    made.set(key, format)
    return format.format(value)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function glassesOf({ unitSystem, glasses = [null, null] }: FormatPrefs): number[] {
  const usual = usualGlasses(unitSystem)
  const sizes = [glasses[0] ?? usual[0], glasses[1] ?? usual[1]].map(Math.round)
  return [...new Set(sizes)].sort((a, b) => a - b)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function digitsFor(value: number): number {
  const size = Math.abs(value)
  if (size >= 10 || size === 0) return 0
  if (size >= 1) return 1
  return size >= 0.1 ? 2 : 3
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function energyFormat(
  unit: FormatPrefs['energyUnit'],
  num: Num,
): Pick<FormatFmt, 'energy' | 'energyNum' | 'energyUnit' | 'energyValue'> {
  const energyValue = (kcal: number): number => (unit === 'kj' ? kcalToKj(kcal) : kcal)
  const energyNum = (kcal: number): string => num(Math.round(energyValue(kcal)), 0)
  const energyUnit = unit === 'kj' ? 'kJ' : 'kcal'
  return { energyUnit, energyValue, energyNum, energy: (kcal) => `${energyNum(kcal)} ${energyUnit}` }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function amountOf(num: Num, value: number): string {
  return num(value, value < 10 ? 1 : 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function metricAmounts(num: Num): Amounts {
  return {
    grams: (amount, unit = 'g') => `${amountOf(num, amount)} ${unit}`,
    volume: (ml) => (ml >= 1000 ? `${num(ml / 1000, litreDigits(ml))} l` : `${num(Math.round(ml), 0)} ml`),
    litres: (ml, digits = 1) => `${num(ml / 1000, digits)} l`,
    volumeUnit: 'ml',
    toMl: (typed) => typed,
    fromMl: (ml) => ml,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function litreDigits(ml: number): number {
  if (ml % 1000 === 0) return 0
  return ml % 100 === 0 ? 1 : 2
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function imperialAmounts(num: Num): Amounts {
  const ounces = (ml: number): number => ml / VOLUME_UNITS.fl_oz
  return {
    grams: (amount, unit = 'g') =>
      unit === 'g' ? `${num(amount / MASS_UNITS.oz, 1)} oz` : `${num(ounces(amount), 1)} fl oz`,
    volume: (ml) => `${amountOf(num, ounces(ml))} fl oz`,
    litres: (ml) => `${num(Math.round(ounces(ml)), 0)} fl oz`,
    volumeUnit: 'fl oz',
    toMl: (typed) => typed * VOLUME_UNITS.fl_oz,
    fromMl: (ml) => Math.round(ounces(ml)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function weightFormat(isImperial: boolean, num: Num): Pick<FormatFmt, 'weight' | 'weightUnit' | 'weightValue'> {
  const weightUnit = isImperial ? 'lb' : 'kg'
  const weightValue = (kg: number): number => (isImperial ? kgToLb(kg) : kg)
  return {
    weightUnit,
    weightValue,
    weight: (kg) => `${num(weightValue(kg), 1, 1)} ${weightUnit}`,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dayFormat({
  locale,
  weekStart = 'monday',
}: FormatPrefs): Pick<FormatFmt, 'date' | 'time' | 'clock' | 'weekdays' | 'weekOf'> {
  const language = intlLocale(locale)
  const time: FormatFmt['time'] = (moment) =>
    new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit' }).format(new Date(moment))
  return {
    weekdays: weekdaysFrom(weekStart),
    weekOf: (date) => weekOf(date, weekStart),
    date: (date, options = { weekday: 'short', day: 'numeric', month: 'short' }) =>
      new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)),
    time,
    clock: (hours) => time(`2026-01-01T${hours}:00`),
  }
}
