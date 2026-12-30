'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/food'
import { MACROS } from '@/components/food/item/macros'
import { NumberField, Row, Stepper, WriteTable } from '@/components/ui'
import { MOST_RECIPE_SERVINGS } from '@/config/amounts'
import { useApp } from '@/page/app/useApp'
import type { RecipeSums } from '@/rules/meals/computeRecipe'
import type { Draft } from './recipeDraft'
import { TitleWithInfo } from './TitleWithInfo'

interface RecipeResultProps {
  draft: Draft
  sums: RecipeSums | null
  onChange: (part: Partial<Draft>) => void
}

// The sum under the ingredients: all of it, for how many, and what one of them gets.
export function RecipeResult({ draft, sums, onChange }: RecipeResultProps): ReactElement {
  const { t, fmt } = useApp()
  const { servings, cookedWeightG } = draft
  const { total, perServing, flags, rawWeightG } = sums ?? { total: {}, perServing: {}, flags: {}, rawWeightG: null }
  const isLeast = flags.energy === 'partial'
  const energyOf = (energy: number | undefined): string => (energy === undefined ? '?' : fmt.energyNum(energy))
  return (
    <WriteTable>
      <Row
        title={<TitleWithInfo title={t('library.whole')} about={t('library.cooked.info')} />}
        subtitle={
          <span className="num">
            <LeastText text={`${energyOf(total.energy)} ${fmt.energyUnit}`} isLeast={isLeast} />
          </span>
        }
      >
        <NumberField
          label={t('library.cooked')}
          placeholder={rawWeightG === null ? null : fmt.num(rawWeightG, 0)}
          value={cookedWeightG}
          onChange={(grams) => onChange({ cookedWeightG: grams })}
          unit="g"
        />
      </Row>
      <Row title={t('library.portionsLabel')}>
        <span className="lib-step" data-needs="servings">
          <Stepper
            value={servings}
            onChange={(next) => onChange({ servings: next })}
            min={0.5}
            max={MOST_RECIPE_SERVINGS}
            ariaLabel={t('library.portionsLabel')}
          />
        </span>
      </Row>
      <div className="lrow lib-one" role="status">
        <b>{t('library.onePortion')}</b>
        <b className="num">
          <LeastText text={energyOf(perServing.energy)} isLeast={isLeast} />
          <small>{fmt.energyUnit}</small>
        </b>
        <span className="lib-one-m num">
          {MACROS.map(({ code, color }) => {
            const grams = perServing[code]
            return (
              <span key={code}>
                <i className="mdot" style={{ background: color }} />
                {grams === undefined ? '?' : fmt.amount(grams)} g <small>{t(`nutrient.${code}`)}</small>
              </span>
            )
          })}
        </span>
      </div>
    </WriteTable>
  )
}
