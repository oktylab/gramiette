import type { ReactNode } from 'react'
import { smallWeight } from '@/components/goal/wayText'
import { BurnBasis } from '@/components/energy/BurnBasis'
import { Info } from '@/components/ui'
import { energy } from '@/contracts/energy'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import type { Suggestion } from '@/rules/energy/suggest'

const TEN = 10
// kcal: a difference below it is not worth a sentence.
const LEAST_DIFFERENCE = 20

// How the target comes about: the burn, and what the pace adds or takes off.
export function WhyInfo({ result: { targets, burn, burnRange, resting, plan } }: { result: Suggestion }): ReactNode {
  const { t, fmt } = useApp()
  const state = useAnswer(energy.get, { query: { date: localISO() } }).data
  const [from, to] = burnRange
  const about = (kcal: number): string => fmt.energy(Math.round(kcal / TEN) * TEN)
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
