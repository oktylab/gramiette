'use client'
import type { ReactElement } from 'react'
import { MACROS } from '@/components/food/item/macros'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { Level } from './Level'
import type { TargetNow } from './levelsOf'

interface TargetLevelProps {
  target: TargetNow
  most: number
}

// The target in the three it is made of. What a lower one gives up stays as an empty end of its bar.
export function TargetLevel({ target, most }: TargetLevelProps): ReactElement {
  const { t, fmt } = useApp()
  const { from, kcal, less, macros } = target
  const value = (
    <span className="level-to">
      {from !== null && (
        <>
          <span className="muted">{fmt.energyNum(from)}</span> <Icon name="arrowRight" />{' '}
        </>
      )}
      <b>{fmt.energyNum(kcal)}</b> <small>{fmt.energyUnit}</small>
    </span>
  )
  const parts = MACROS.map(({ code, color }) => ({ share: macros[code].kcal / most, color }))
  return (
    <div className="level-target">
      <Level
        name={t('progress.levels.target')}
        value={value}
        parts={less ? [...parts, { share: less / most, color: 'var(--surface-3)' }] : parts}
      />
      <div className="level-m">
        {MACROS.map(({ code, color }) => (
          <div key={code}>
            <span className="small muted">
              <i className="dot" style={{ background: color }} />
              {t(`nutrient.${code}`)}
            </span>
            <span className="num">{`${fmt.num(macros[code].g, 0)} g`}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
