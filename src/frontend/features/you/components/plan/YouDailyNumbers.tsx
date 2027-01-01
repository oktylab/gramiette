import type { ReactElement } from 'react'
import { EnergyPaceLines } from '@/frontend/components/energy/EnergyPaceLines'
import { UiFold, UiRow, UiSection, UiRowBox, UiRowFrame, UiRowPart } from '@/frontend/components/ui'
import { paceWay } from '@/frontend/utils/energy/energyPaceWay'
import { youPlanNotes } from '@/frontend/features/you/utils/plan/youPlanNotes'
import type { YouPlanDraft } from '@/frontend/features/you/hooks/useYouPlanDraft'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { EnergyOwnPaceProblem } from '@/frontend/utils/energy/energyPaceProblem'
import { ruledTargets } from '@/shared/calculations/energy/macroTargets'
import { macroKcal } from '@/shared/calculations/energy/split'
import { YouDailyNumber } from './YouDailyNumber'
import { YOU_PLAN_TARGETS } from '@/frontend/features/you/config/youPlan'
import { YouTargetRow } from './YouTargetRow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouDailyNumbersProps {
  draft: YouPlanDraft
  problem: EnergyOwnPaceProblem | null
  hasPace: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouDailyNumbers({ draft, problem, hasPace }: YouDailyNumbersProps): ReactElement {
  const app = useApp()
  const { t, fmt } = app
  const { plan, now, numbers } = draft
  const { state, body, cfg } = now
  const energy = numbers.energy ?? plan.energy
  const { reasons } = ruledTargets(energy, body, draft.goal.goal.kind, cfg)
  const sum = macroKcal(numbers)
  const notes = plan.saved ? [] : youPlanNotes(plan, state, app)
  return (
    <UiSection title={t('you.plan.numbers')}>
      {YOU_PLAN_TARGETS.main.map((field) => (
        <YouDailyNumber key={field} field={field} draft={draft} reasons={reasons} />
      ))}
      <div>
        {sum > 0 && Math.abs(sum - energy) >= 20 && (
          <UiRow title={t('you.plan.sum')} value={<span className="tabular-nums">{fmt.energy(sum)}</span>} />
        )}
        {!hasPace && (
          <EnergyPaceLines way={paceWay(plan.planned.energy, plan.plan, plan)} problem={problem} today={state.today} />
        )}
      </div>
      <UiRowBox id="more">
        <UiFold isInCard title={t('you.plan.more')}>
          {YOU_PLAN_TARGETS.more.map((field) => (
            <YouTargetRow
              key={field}
              field={field}
              value={numbers[field]}
              onChange={(value) => draft.setOther(field, value)}
            />
          ))}
        </UiFold>
      </UiRowBox>
      <div>
        {notes.map((note) => (
          <UiRowFrame key={note}>
            <UiRowPart look="note" as={<span className="text-label-2" />}>
              {note}
            </UiRowPart>
          </UiRowFrame>
        ))}
      </div>
    </UiSection>
  )
}
