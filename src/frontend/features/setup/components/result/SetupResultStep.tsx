import type { ReactElement } from 'react'
import { energyArrivalDay } from '@/frontend/utils/energy/energyArrivalDay'
import { EnergyPacePicker } from '@/frontend/components/energy/EnergyPacePicker'
import { UiAnswer, UiEmojiShown, UiSection } from '@/frontend/components/ui'
import type { SetupAnswers } from '@/frontend/features/setup/hooks/useSetupDraft'
import { draftWithPace } from '@/frontend/features/setup/utils/setupDraft'
import { SetupStepView } from '@/frontend/features/setup/components/steps/SetupStepView'
import { SETUP_GOAL_PICTURES } from '@/frontend/features/setup/config/setup'
import { useApp } from '@/frontend/hooks/app/useApp'
import { isMoving } from '@/shared/calculations/energy/goal'
import { forecastEnd, paceWay } from '@/frontend/utils/energy/energyPaceWay'
import { SetupMacroSplit } from './SetupMacroSplit'
import { SetupWhyButton } from './SetupWhyButton'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupResultStepProps {
  answers: SetupAnswers
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupResultStep({ answers }: SetupResultStepProps): ReactElement | null {
  const { t, fmt } = useApp()
  const { draft, set, result, goal, paceProblem, today } = answers
  if (!result) return null
  const { targets, plan } = result
  const { targetKg, weightKg } = draft
  const way = paceWay(targets.energy, plan, forecastEnd(result.forecast, today))
  return (
    <SetupStepView
      title={t('setup.result')}
      picture={draft.goal && <UiEmojiShown name={SETUP_GOAL_PICTURES[draft.goal]} look="head" />}
    >
      <UiAnswer as={<section />}>
        <div className="mb-24 flex items-start justify-between gap-12">
          <div className="min-w-0">
            <div className="text-[min(4rem,20vw)] leading-1 font-780 tracking-20 proportional-nums">
              {fmt.energyNum(targets.energy)}
            </div>
            <div className="mt-6 text-label-2">{t('common.perDay', { unit: fmt.energyUnit })}</div>
          </div>
          <SetupWhyButton result={result} />
        </div>
        <SetupMacroSplit targets={targets} />
        {way.date && targetKg && (
          <p className="mt-18 font-650 tabular-nums">
            {t('setup.result.by', { v: fmt.weight(targetKg), date: energyArrivalDay(way.date, today, fmt) })}
          </p>
        )}
      </UiAnswer>
      {goal && isMoving(goal.kind) && (
        <UiSection look="near">
          <EnergyPacePicker
            isShort
            goal={goal}
            way={way}
            problem={paceProblem}
            leftKg={targetKg && weightKg && targetKg - weightKg}
            today={today}
            onPick={(pace) => set(draftWithPace(draft, goal, pace, plan.kgPerWeek))}
            onChange={(own) => set({ pace: 'custom', own, typed: own })}
          />
        </UiSection>
      )}
    </SetupStepView>
  )
}
