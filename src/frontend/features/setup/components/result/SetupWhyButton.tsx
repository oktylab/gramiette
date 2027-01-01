import { useQuery } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { EnergyBurnBasis } from '@/frontend/components/energy/EnergyBurnBasis'
import { smallWeight } from '@/frontend/utils/energy/energyPaceWay'
import { UiInfoButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { EnergySuggestion } from '@/frontend/utils/energy/energyPropose'
import { round10 } from '@/shared/utils/numbers'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupWhyButtonProps {
  result: EnergySuggestion
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupWhyButton({
  result: { targets, burn, burnRange, resting, plan },
}: SetupWhyButtonProps): ReactElement {
  const { t, fmt } = useApp()
  const { data: state } = useQuery(energyQueries.state(clockCalendar.localISO()))
  const [from, to] = burnRange
  const about = (kcal: number): string => fmt.energy(round10(kcal))
  const difference = targets.energy - burn
  const words = { pace: smallWeight(Math.abs(plan.kgPerWeek), fmt), diff: about(Math.abs(difference)) }
  return (
    <UiInfoButton title={t('setup.why')} wiki="daily-burn" more={t('common.readMore')}>
      <p>{t('setup.why.info', { from: fmt.energyNum(from), to: fmt.energy(to), rest: about(resting) })}</p>
      <p className="text-label-2">
        <EnergyBurnBasis energy={state?.ready ? state : null} />
      </p>
      {Math.abs(difference) >= 20 && (
        <p>{difference < 0 ? t('setup.why.less.info', words) : t('setup.why.more.info', words)}</p>
      )}
    </UiInfoButton>
  )
}
