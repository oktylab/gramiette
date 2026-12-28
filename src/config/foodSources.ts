// These travel with the app; Open Food Facts is asked over the network.
export const FOOD_TABLE_IDS = ['usda', 'ciqual', 'swiss', 'bls', 'norway', 'sweden', 'tfda'] as const
export type FoodTableId = (typeof FOOD_TABLE_IDS)[number]

export const FOOD_SOURCE_IDS = ['off', ...FOOD_TABLE_IDS] as const
export type FoodSourceId = FoodTableId | 'off'

export interface SourceInfo {
  id: FoodSourceId
  /** for a mark */
  short: string
  /** as its publisher calls it */
  name: string
  /** ISO 3166, two letters; null: the whole world */
  country: string | null
  link: string
  /** switched on until the person says otherwise */
  on: boolean
}

// The last four are off: names in English but none in French, and mostly the same everyday foods again.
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

// Among equally good names the first table here comes first: the one with the most values and names people write
// themselves, and for French the two with French names.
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
// The person's own foods and recipes come from none.
export function sourceOf(id: string): SourceInfo | null {
  return FOOD_SOURCE_LIST.find((source) => source.id === id) ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of the switches only what the person changed is stored, so a new default reaches everybody else.
export function sourcesOn(chosen: Partial<Record<string, boolean>> = {}): FoodSourceId[] {
  return FOOD_SOURCE_LIST.filter(({ id, on }) => chosen[id] ?? on).map(({ id }) => id)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tablesOn(chosen?: Partial<Record<string, boolean>>): FoodTableId[] {
  return sourcesOn(chosen).filter((id): id is FoodTableId => id !== 'off')
}
