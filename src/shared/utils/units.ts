////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type NutrientMass = 'g' | 'mg' | 'µg'

export const kgToLb = (kg: number): number => kg / 0.45359237

export const lbToKg = (lb: number): number => lb * 0.45359237

export const cmToInches = (cm: number): number => cm / 2.54

export const inchesToCm = (inches: number): number => inches * 2.54

export const kcalToKj = (kcal: number): number => kcal * 4.184

export const kjToKcal = (kj: number): number => kj / 4.184

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function convertNutrientMass(amount: number, from: NutrientMass, to: NutrientMass): number {
  const perGram = { g: 1, mg: 1e3, µg: 1e6 }
  const [per, over] = [perGram[to], perGram[from]]
  return per >= over ? amount * (per / over) : amount / (over / per)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function parseNutrientUnit(written: string): NutrientMass | 'kcal' | 'kj' | null {
  const unit = written
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\(s\)$/, '')
  if (/^(g|grams?)$/.test(unit)) return 'g'
  if (/^(mg|milligram)$/.test(unit)) return 'mg'
  if (/^(\u03bcg|ug|mcg|microgram)$/.test(unit)) return 'µg'
  if (/^(kcal|cal|calories?)$/.test(unit)) return 'kcal'
  return unit === 'kj' ? unit : null
}
