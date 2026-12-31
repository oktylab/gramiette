import type { ReactElement } from 'react'
import { NUTRIENT_ARC_LOOK, NUTRIENT_ARC_LOOKS, NUTRIENT_PLATE } from '@/frontend/config/nutrients/nutrientPlate'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { dash, type NutrientPlateArc } from '@/frontend/utils/nutrients/nutrientArcs'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface NutrientRingArcProps {
  arc: NutrientPlateArc
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function NutrientRingArc({ arc: { is, code, from, length, cut } }: NutrientRingArcProps): ReactElement {
  const circle = { cx: 50, cy: 50, r: NUTRIENT_PLATE.radius, strokeWidth: NUTRIENT_PLATE.rim }
  return (
    <>
      <circle
        {...circle}
        className={uiLooks(NUTRIENT_ARC_LOOK, NUTRIENT_ARC_LOOKS[is])}
        style={{ ...(code && { '--arc': NUTRIENT_MACRO_COLOR[code] }), ...dash(from, length) }}
      />
      {cut !== undefined && (
        <circle
          {...circle}
          className={uiLooks(NUTRIENT_ARC_LOOK, NUTRIENT_ARC_LOOKS.cut)}
          style={dash(from + length * cut, NUTRIENT_PLATE.gap)}
        />
      )}
    </>
  )
}
