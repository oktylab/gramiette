export const FOOD_TABLE_IDS = ['usda', 'ciqual', 'swiss', 'bls', 'norway', 'sweden', 'tfda'] as const

export type FoodTableId = (typeof FOOD_TABLE_IDS)[number]

export const FOOD_SOURCE_IDS = ['off', ...FOOD_TABLE_IDS] as const

export type FoodSourceId = FoodTableId | 'off'

export interface SourceInfo {
  id: FoodSourceId
  short: string
  name: string
  country: string | null
  link: string
  on: boolean
}

export const FOOD_SOURCE_LIST: SourceInfo[] = [
  {
    id: 'off',
    short: 'OFF',
    name: 'Open Food Facts',
    country: null,
    link: 'https://world.openfoodfacts.org/',
    on: true,
  },
  {
    id: 'usda',
    short: 'USDA',
    name: 'USDA FoodData Central',
    country: 'US',
    link: 'https://fdc.nal.usda.gov/',
    on: true,
  },
  { id: 'ciqual', short: 'Ciqual', name: 'Anses-Ciqual', country: 'FR', link: 'https://ciqual.anses.fr/', on: true },
  {
    id: 'swiss',
    short: 'Swiss',
    name: 'Swiss Food Composition Database',
    country: 'CH',
    link: 'https://naehrwertdaten.ch/en/',
    on: true,
  },
  {
    id: 'bls',
    short: 'BLS',
    name: 'Bundeslebensmittelschlüssel',
    country: 'DE',
    link: 'https://www.blsdb.de/',
    on: false,
  },
  {
    id: 'norway',
    short: 'MVT',
    name: 'Matvaretabellen',
    country: 'NO',
    link: 'https://www.matvaretabellen.no/en/',
    on: false,
  },
  {
    id: 'sweden',
    short: 'SLV',
    name: 'Livsmedelsverket',
    country: 'SE',
    link: 'https://www.livsmedelsverket.se/en/',
    on: false,
  },
  {
    id: 'tfda',
    short: 'TFDA',
    name: 'Taiwan Food Nutrient Database',
    country: 'TW',
    link: 'https://consumer.fda.gov.tw/Food/TFND.aspx?nodeID=178',
    on: false,
  },
]

const ORDER: Record<'en' | 'fr', FoodTableId[]> = {
  en: ['usda', 'swiss', 'ciqual', 'bls', 'norway', 'sweden', 'tfda'],
  fr: ['ciqual', 'swiss', 'usda', 'bls', 'norway', 'sweden', 'tfda'],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tableOrder(locale = 'en'): FoodTableId[] {
  return locale === 'fr' ? ORDER.fr : ORDER.en
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sourceOf(id: string): SourceInfo | null {
  return FOOD_SOURCE_LIST.find((source) => source.id === id) ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sourcesOn(chosen: Partial<Record<string, boolean>> = {}): FoodSourceId[] {
  return FOOD_SOURCE_LIST.filter(({ id, on }) => chosen[id] ?? on).map(({ id }) => id)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tablesOn(chosen?: Partial<Record<string, boolean>>): FoodTableId[] {
  return sourcesOn(chosen).filter((id): id is FoodTableId => id !== 'off')
}
