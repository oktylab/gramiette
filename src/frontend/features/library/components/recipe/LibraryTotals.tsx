import { UiFigure } from '@/frontend/components/ui'
import type { ReactElement } from 'react'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryTotalsProps {
  nutrients: NutrientMap
  flags: NutrientFlags
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryTotals({ nutrients, flags }: LibraryTotalsProps): ReactElement {
  const { t, fmt } = useApp()
  const { energy } = nutrients
  return (
    <div>
      {energy === undefined ? (
        <UiFigure as={<div className="text-label-2" />}>{t('library.noEnergy')}</UiFigure>
      ) : (
        <UiFigure look="recipe" unit={fmt.energyUnit}>
          <NutrientLeastText text={fmt.energyNum(energy)} isLeast={flags.energy === 'partial'} />
        </UiFigure>
      )}
      <dl className="mt-18 grid grid-cols-[repeat(auto-fit,minmax(clamp(4.6rem,(15rem-100%)*999,100%),1fr))] gap-x-16 gap-y-10">
        {MACRO_CODES.map((code) => {
          const grams = nutrients[code]
          const text = grams === undefined ? '?' : `${fmt.amount(grams)}\u00a0g`
          return (
            <div key={code}>
              <dt className="text-14 text-label-2">
                {t(`nutrient.${code}`)}
                <i
                  className="ms-8 inline-block size-8 rounded-[3px]"
                  style={{ background: NUTRIENT_MACRO_COLOR[code] }}
                />
              </dt>
              <dd className="text-19 font-620 tracking-20 tabular-nums">
                <NutrientLeastText text={text} isLeast={flags[code] === 'partial'} />
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
