'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import { MACROS } from '@/components/nutrients/macros'
import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'

interface TotalsProps {
  nutrients: NutrientMap
  flags: NutrientFlags
}

export function Totals({ nutrients, flags }: TotalsProps): ReactElement {
  const { t, fmt } = useApp()
  const { energy } = nutrients
  return (
    <div>
      {energy === undefined ? (
        <div className="fig muted">{t('library.noEnergy')}</div>
      ) : (
        <div className="big">
          <LeastText text={fmt.energyNum(energy)} isLeast={flags.energy === 'partial'} />
          <small>{fmt.energyUnit}</small>
        </div>
      )}
      <dl className="lib-macros">
        {MACROS.map(({ code, color }) => {
          const grams = nutrients[code]
          const text = grams === undefined ? '?' : `${fmt.amount(grams)}\u00a0g`
          return (
            <div key={code}>
              <dt>
                {t(`nutrient.${code}`)}
                <i className="mdot" style={{ background: color }} />
              </dt>
              <dd className="num">
                <LeastText text={text} isLeast={flags[code] === 'partial'} />
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
