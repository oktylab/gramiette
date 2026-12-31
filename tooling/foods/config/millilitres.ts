import type { Fixed } from '@/shared/core/fixed'
import { VOLUME_UNITS } from '@/shared/config/system/units'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ML_BY_NAME: Fixed<Partial<Record<string, number>>> = {
  cup: VOLUME_UNITS.cup,
  tablespoon: VOLUME_UNITS.tbsp,
  tbsp: VOLUME_UNITS.tbsp,
  teaspoon: VOLUME_UNITS.tsp,
  tsp: VOLUME_UNITS.tsp,
  'fl oz': VOLUME_UNITS.fl_oz,
  milliliter: 1,
  ml: 1,
  liter: VOLUME_UNITS.l,
  l: VOLUME_UNITS.l,
}
