import type { ReactElement } from 'react'
import { BurnBasis } from '@/components/energy/BurnBasis'
import { smallWeight } from '@/components/energy/paceWay'
import { Info } from '@/components/ui'
import { energy } from '@/contracts/energy'
import { useLater } from '@/page/api/useLater'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import type { Suggestion } from '@/rules/energy/plan/propose'

const LEAST_DIFFERENCE = 20

export function WhyInfo({ result: { targets, burn, burnRange, resting, plan } }: { result: Suggestion }): ReactElement {
  const { t, fmt } = useApp()
  const state = useLater(energy.get, { query: { date: localISO() } })
  const [from, to] = burnRange
  const about = (kcal: number): string => fmt.energy(Math.round(kcal / 10) * 10)
  const difference = targets.energy - burn
  const words = { pace: smallWeight(Math.abs(plan.kgPerWeek), fmt), diff: about(Math.abs(difference)) }
  return (
    <Info title={t('setup.why')} wiki="daily-burn" more={t('setup.readMore')}>
      <p>{t('setup.why.info', { from: fmt.energyNum(from), to: fmt.energy(to), rest: about(resting) })}</p>
      <p className="muted">
        <BurnBasis energy={state?.ready ? state : null} />
      </p>
      {Math.abs(difference) >= LEAST_DIFFERENCE && (
        <p>{difference < 0 ? t('setup.why.less.info', words) : t('setup.why.more.info', words)}</p>
      )}
    </Info>
  )
}
