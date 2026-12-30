import { weekdaysFrom, weekOf, type WeekStart } from '@/domain/days'
import { type NutrientCode, unitOf } from '@/domain/nutrients'
import { kcalToKj, kgToLb } from '@/domain/units'
import { intlLocale } from '@/i18n/locales'

export interface Prefs {
  locale: string
  energyUnit: 'kcal' | 'kj'
  unitSystem: 'metric' | 'imperial'
  weekStart?: WeekStart
  glasses?: readonly [small: number | null, large: number | null]
}

// Stored are kcal, g, mg, µg, ml and kg. These turn them into what the person reads.
export interface Fmt {
  /** at most so many digits, and at least `least` */
  num: (value: number, digits?: number, least?: number) => string
  /** with a tenth below 10, whole from there on */
  amount: (value: number) => string
  energyUnit: 'kJ' | 'kcal'
  energyValue: (kcal: number) => number
  energy: (kcal: number) => string
  /** without its unit */
  energyNum: (kcal: number) => string
  nutrient: (code: NutrientCode, amount: number) => string
  grams: (amount: number, unit?: 'g' | 'ml') => string
  /** one drink */
  volume: (ml: number) => string
  /** the drinks of a day, or the goal for them */
  litres: (ml: number, digits?: number) => string
  /** what drinks are typed in */
  volumeUnit: 'fl oz' | 'ml'
  toMl: (typed: number) => number
  fromMl: (ml: number) => number
  /** in ml, the smaller first */
  glasses: number[]
  weight: (kg: number) => string
  weightValue: (kg: number) => number
  weightUnit: 'lb' | 'kg'
  weekdays: number[]
  /** the first day of the week it is in */
  weekOf: (date: string) => string
  date: (date: string, options?: Intl.DateTimeFormatOptions) => string
  time: (moment: Date | string) => string
}

type Num = Fmt['num']

// Of the United States.
const FL_OZ_ML = 29.5735295625
const G_PER_OZ = 28.349523125

const SHORT_DATE: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Making one takes the phone longer than using it.
class NumberFormats {
  private readonly made = new Map<string, Intl.NumberFormat>()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  of(locale: string, most: number, least = 0): Intl.NumberFormat {
    const key = `${locale}:${most}:${least}`
    const format =
      this.made.get(key) ??
      new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: most, minimumFractionDigits: least })
    this.made.set(key, format)
    return format
  }
}

const numberFormats = new NumberFormats()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function makeFormat(prefs: Prefs): Fmt {
  const { locale, energyUnit, unitSystem } = prefs
  const isImperial = unitSystem === 'imperial'
  const num: Num = (value, digits, least) => numberFormats.of(locale, digits ?? digitsFor(value), least).format(value)
  const energy = energyFormat(energyUnit, num)
  return {
    num,
    amount: (value) => amountOf(num, value),
    ...energy,
    nutrient: (code, amount) => (code === 'energy' ? energy.energy(amount) : `${num(amount)} ${unitOf(code)}`),
    ...(isImperial ? imperialAmounts(num) : metricAmounts(num)),
    glasses: glassesOf(prefs),
    ...weightFormat(isImperial, locale),
    ...dayFormat(prefs),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function usualGlasses(unitSystem: Prefs['unitSystem']): [small: number, large: number] {
  return unitSystem === 'imperial' ? [Math.round(8 * FL_OZ_ML), Math.round(16 * FL_OZ_ML)] : [250, 500]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function glassesOf({ unitSystem, glasses = [null, null] }: Prefs): number[] {
  const usual = usualGlasses(unitSystem)
  const sizes = [glasses[0] ?? usual[0], glasses[1] ?? usual[1]].map(Math.round)
  return [...new Set(sizes)].sort((a, b) => a - b)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// As many as say something at this size: 1234, 56, 7.8, 0.45, 0.012.
function digitsFor(value: number): number {
  const size = Math.abs(value)
  if (size >= 10 || size === 0) return 0
  if (size >= 1) return 1
  return size >= 0.1 ? 2 : 3
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function energyFormat(
  unit: Prefs['energyUnit'],
  num: Num,
): Pick<Fmt, 'energy' | 'energyNum' | 'energyUnit' | 'energyValue'> {
  const energyValue = (kcal: number): number => (unit === 'kj' ? kcalToKj(kcal) : kcal)
  const energyNum = (kcal: number): string => num(Math.round(energyValue(kcal)), 0)
  const energyUnit = unit === 'kj' ? 'kJ' : 'kcal'
  return { energyUnit, energyValue, energyNum, energy: (kcal) => `${energyNum(kcal)} ${energyUnit}` }
}

const amountOf = (num: Num, value: number): string => num(value, value < 10 ? 1 : 0)

type Amounts = Pick<Fmt, 'grams' | 'volume' | 'litres' | 'volumeUnit' | 'toMl' | 'fromMl'>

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
  const ounces = (ml: number): number => ml / FL_OZ_ML
  return {
    grams: (amount, unit = 'g') =>
      unit === 'g' ? `${num(amount / G_PER_OZ, 1)} oz` : `${num(ounces(amount), 1)} fl oz`,
    volume: (ml) => `${amountOf(num, ounces(ml))} fl oz`,
    litres: (ml) => `${num(Math.round(ounces(ml)), 0)} fl oz`,
    volumeUnit: 'fl oz',
    toMl: (typed) => typed * FL_OZ_ML,
    fromMl: (ml) => Math.round(ounces(ml)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Always one decimal, so that 80.0 and 79.4 line up in a list.
function weightFormat(isImperial: boolean, locale: string): Pick<Fmt, 'weight' | 'weightUnit' | 'weightValue'> {
  const weightUnit = isImperial ? 'lb' : 'kg'
  const weightValue = (kg: number): number => (isImperial ? kgToLb(kg) : kg)
  return {
    weightUnit,
    weightValue,
    weight: (kg) => `${numberFormats.of(locale, 1, 1).format(weightValue(kg))} ${weightUnit}`,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dayFormat({ locale, weekStart = 'monday' }: Prefs): Pick<Fmt, 'date' | 'time' | 'weekdays' | 'weekOf'> {
  const language = intlLocale(locale)
  return {
    weekdays: weekdaysFrom(weekStart),
    weekOf: (date) => weekOf(date, weekStart),
    // a day has no time zone: read and written in the same one, it stays the day it is
    date: (date, options = SHORT_DATE) =>
      new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`)),
    time: (moment) =>
      new Intl.DateTimeFormat(language, { hour: '2-digit', minute: '2-digit' }).format(new Date(moment)),
  }
}
