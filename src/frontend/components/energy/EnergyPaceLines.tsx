import type { ReactElement } from 'react'
import { UiInfoButton, UiRowFrame, UiRowPart } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { EnergyOwnPaceProblem } from '@/frontend/utils/energy/energyPaceProblem'
import { paceWarnings, type EnergyPaceWay, paceProblemText } from '@/frontend/utils/energy/energyPaceWay'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface EnergyPaceLinesProps {
  way: EnergyPaceWay
  problem: EnergyOwnPaceProblem | null
  today: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function EnergyPaceLines({ way, problem, today }: EnergyPaceLinesProps): ReactElement {
  const app = useApp()
  const { t } = app
  const warnings = paceWarnings(problem ? { ...way, limit: null } : way, app)
  return (
    <>
      {problem && (
        <UiRowFrame>
          <UiRowPart look="note" as={<span className="text-danger tabular-nums" role="alert" />}>
            {paceProblemText(problem, today, app)}
          </UiRowPart>
        </UiRowFrame>
      )}
      {warnings[0] && (
        <UiRowFrame>
          <UiRowPart look="note" as={<span className="tabular-nums" />}>
            {warnings[0].text}
          </UiRowPart>
          <UiInfoButton title={t('goal.warn')} wiki="pace-of-loss" more={t('common.readMore')}>
            {warnings.map(({ text, risk }) => (
              <div key={text}>
                <p className="font-550 text-label">{text}</p>
                <p>{risk}</p>
              </div>
            ))}
          </UiInfoButton>
        </UiRowFrame>
      )}
    </>
  )
}
