'use client'
import type { ReactElement } from 'react'
import { LeastText } from '@/components/nutrients/LeastText'
import type { NutrientCode, NutrientFlags } from '@/domain/nutrients'
import { useApp } from '@/page/app/useApp'
import { isPart } from './nutrientOrder'

interface NutrientLineProps {
  code: NutrientCode
  value?: number
  flag?: NutrientFlags[NutrientCode]
  goal?: number
}

export function NutrientLine({ code, value, flag, goal }: NutrientLineProps): ReactElement {
  const { t, fmt } = useApp()
  const about = flag === 'estimated' ? '~' : ''
  return (
    <div className={isPart(code) ? 'part' : undefined}>
      <dt>{t(`nutrient.${code}`)}</dt>
      {value === undefined ? (
        <dd className="muted">{t('food.notStated')}</dd>
      ) : (
        <>
          <dd className="num">
            {flag === 'trace' ? (
              t('food.traces')
            ) : (
              <LeastText text={about + fmt.nutrient(code, value)} isLeast={flag === 'partial'} />
            )}
          </dd>
          <dd className="num muted">{goal ? `${fmt.num((value / goal) * 100, 0)} %` : ''}</dd>
        </>
      )}
    </div>
  )
}
