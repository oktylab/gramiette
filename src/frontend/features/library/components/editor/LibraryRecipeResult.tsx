import type { ReactElement } from 'react'
import type { RecipeSums } from '@/shared/calculations/foods/recipeSums'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { NutrientLeastText } from '@/frontend/components/nutrients/NutrientLeastText'
import { UiNumberField, UiRow, UiSection, UiRowFrame } from '@/frontend/components/ui'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { LibraryRecipeDraft } from '@/frontend/features/library/utils/libraryRecipeDraft'
import { LibraryPortionsRow } from '@/frontend/features/library/components/recipe/LibraryPortionsRow'
import { LibraryTitleWithInfo } from './LibraryTitleWithInfo'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface LibraryRecipeResultProps {
  draft: LibraryRecipeDraft
  sums: RecipeSums | null
  onChange: (part: Partial<LibraryRecipeDraft>) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function LibraryRecipeResult({ draft, sums, onChange }: LibraryRecipeResultProps): ReactElement {
  const { t, fmt } = useApp()
  const { servings, cookedWeightG } = draft
  const { total, perServing, flags, rawWeightG } = sums ?? { total: {}, perServing: {}, flags: {}, rawWeightG: null }
  const isLeast = flags.energy === 'partial'
  const energyOf = (energy?: number): string => (energy === undefined ? '?' : fmt.energyNum(energy))
  return (
    <UiSection look="table">
      <UiRow
        look="field"
        title={<LibraryTitleWithInfo title={t('library.whole')} about={t('library.cooked.info')} />}
        subtitle={
          <span className="tabular-nums">
            <NutrientLeastText text={`${energyOf(total.energy)} ${fmt.energyUnit}`} isLeast={isLeast} />
          </span>
        }
      >
        <UiNumberField
          label={t('library.cooked')}
          placeholder={rawWeightG === null ? null : fmt.num(rawWeightG, 0)}
          value={cookedWeightG}
          onChange={(grams) => onChange({ cookedWeightG: grams })}
          unit="g"
        />
      </UiRow>
      <LibraryPortionsRow
        title={t('library.portionsLabel')}
        value={servings}
        onChange={(next) => onChange({ servings: next })}
        needs="servings"
      />
      <UiRowFrame look="total" as={<div role="status" />}>
        <b className="text-17 font-650">{t('library.onePortion')}</b>
        <b className="ms-auto text-28/1.2 font-720 tracking-[-0.035em] tabular-nums">
          <NutrientLeastText text={energyOf(perServing.energy)} isLeast={isLeast} />
          <small className="ms-4 text-14 font-450 tracking-0 text-label-2">{fmt.energyUnit}</small>
        </b>
        <span className="flex flex-[1_0_100%] flex-wrap justify-between gap-x-14 gap-y-2 tabular-nums">
          {MACRO_CODES.map((code) => {
            const grams = perServing[code]
            return (
              <span key={code}>
                <i
                  className="me-7 inline-block size-8 rounded-[3px]"
                  style={{ background: NUTRIENT_MACRO_COLOR[code] }}
                />
                {grams === undefined ? '?' : fmt.amount(grams)} g{' '}
                <small className="text-14 font-450 tracking-0 text-label-2">{t(`nutrient.${code}`)}</small>
              </span>
            )
          })}
        </span>
      </UiRowFrame>
    </UiSection>
  )
}
