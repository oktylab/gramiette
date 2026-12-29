'use client'
import { type ReactElement, useState } from 'react'
import { Row } from '@/components/ui'
import { LETTERS } from '@/config/letters'
import { servings } from '@/contracts/servings'
import { tenths } from '@/domain/numbers'
import type { Amount } from '@/features/food/amount'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'
import { useApp } from '@/page/app/useApp'
import type { Measured } from '@/rules/foods/portionSize'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

export interface OwnPortionProps {
  foodId: string | null
  /** with the person's own portions in it */
  basis: NutritionBasis
  unit: string
  /** the amount in g or ml, where that is known */
  weight: Measured | null
  onAmount: (amount: Amount) => void
}

// An amount can be kept under a name of one's own ("My bowl"), and one that was kept can go again.
export function OwnPortion({ foodId, basis, unit, weight, onAmount }: OwnPortionProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { save } = useSave()
  const [name, setName] = useState<string | null>(null)
  const label = name?.trim()
  const chosen = basis.servings?.find(({ id }) => id.startsWith('u-') && `serving:${id}` === unit)

  function keep(): void {
    if (!foodId || !weight || !label) return
    const portion = { foodId, label, quantity: tenths(weight.quantity), unit: weight.unit }
    void save(async () => {
      const { serving } = await ask(servings.save, { body: portion })
      invalidate(servings)
      setName(null)
      onAmount({ amount: 1, unit: `serving:${serving.id}` })
    })
  }
  function forget(id: string): void {
    void save(async () => {
      await ask(servings.remove, { params: { id } })
      if (weight) onAmount({ amount: weight.quantity, unit: weight.unit })
      invalidate(servings)
    })
  }

  return (
    <>
      {foodId && weight && !chosen && name === null && (
        <Row
          title={t('food.savePortion', { amount: fmt.grams(weight.quantity, weight.unit) })}
          onClick={() => setName('')}
        />
      )}
      {name !== null && (
        <form
          className="lrow"
          onSubmit={(event) => {
            event.preventDefault()
            keep()
          }}
        >
          <input
            className="field flex-1"
            autoFocus
            maxLength={LETTERS.portion}
            value={name}
            onChange={({ target }) => setName(target.value)}
            placeholder={t('food.portionName')}
            aria-label={t('food.portionName')}
          />
          <button className="btn sm" disabled={!label}>
            {t('food.save')}
          </button>
        </form>
      )}
      {chosen && <Row title={t('food.forgetPortion', { name: chosen.label })} onClick={() => forget(chosen.id)} />}
    </>
  )
}
