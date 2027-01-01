import type { ReactElement } from 'react'
import { NUTRIENT_MACRO_COLOR } from '@/frontend/config/nutrients/nutrient'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { ChartDot } from '@/frontend/components/charts/ChartDot'
import { UiIcon } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressLevel } from './ProgressLevel'
import type { ProgressTargetNow } from '@/frontend/features/progress/utils/checkin/progressLevels'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressTargetLevelProps {
  target: ProgressTargetNow
  most: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressTargetLevel({ target, most }: ProgressTargetLevelProps): ReactElement {
  const { t, fmt } = useApp()
  const { from, kcal, less, macros } = target
  const value = (
    <span className="text-[min(1.5rem,7.5cqi)] font-640 tracking-30 whitespace-nowrap">
      {from !== null && (
        <>
          <span className="text-label-2">{fmt.energyNum(from)}</span> <UiIcon name="arrowRight" look="between" />{' '}
        </>
      )}
      {fmt.energyNum(kcal)} <small className="text-14 font-500 tracking-0 text-label-2">{fmt.energyUnit}</small>
    </span>
  )
  const parts = MACRO_CODES.map((code) => ({ share: macros[code].kcal / most, color: NUTRIENT_MACRO_COLOR[code] }))
  return (
    <div className="@container border-t border-hairline pt-14">
      <ProgressLevel
        name={t('progress.levels.target')}
        value={value}
        parts={less ? [...parts, { share: less / most, color: 'var(--color-card-3)' }] : parts}
      />
      <div className="mt-14 grid grid-cols-[repeat(auto-fit,minmax(max(4.2rem,27%),1fr))] gap-8">
        {MACRO_CODES.map((code) => (
          <div key={code}>
            <span className="block text-14/1.42 text-label-2 *:me-6">
              <ChartDot color={NUTRIENT_MACRO_COLOR[code]} />
              {t(`nutrient.${code}`)}
            </span>
            <span className="block tabular-nums">{`${fmt.num(macros[code].g, 0)} g`}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
