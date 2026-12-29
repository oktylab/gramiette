'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import type { RecipeSums } from '@/rules/meals/computeRecipe'

export function PortionEnergy({ sums }: { sums: RecipeSums | null }): ReactElement | null {
  const { t, fmt } = useApp()
  const energy = sums?.perServing.energy
  if (!sums || energy === undefined) return null
  const text = `${fmt.energyNum(energy)} ${fmt.energyUnit}`
  return (
    <div className="lib-per">
      <span>{t('library.perPortion')}</span>
      <b className="num">
        <LeastText text={text} isLeast={sums.flags.energy === 'partial'} />
      </b>
    </div>
  )
}
