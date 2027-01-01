import type { Fixed } from '@/shared/core/fixed'
import type { FoodSourceId } from '@/shared/enums/foodSources'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface SourceInfo {
  id: FoodSourceId
  short: string
  name: string
  country: string | null
  link: string
  on: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const FOOD_SOURCE_LIST: Fixed<SourceInfo[]> = [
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
