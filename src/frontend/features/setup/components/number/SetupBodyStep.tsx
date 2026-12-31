import type { ReactElement } from 'react'
import { BodyHeightField } from '@/frontend/components/body/BodyHeightField'
import { BodyWeightField } from '@/frontend/components/body/BodyWeightField'
import { UiNumberField, UiRuler } from '@/frontend/components/ui'
import { SetupStepView } from '@/frontend/features/setup/components/steps/SetupStepView'
import { SETUP_FIELDS } from '@/frontend/features/setup/config/setup'
import type { SetupChange, SetupDraft, SetupProblem } from '@/frontend/features/setup/schemas/setupDraft'
import { startOf } from '@/frontend/features/setup/utils/setupDraft'
import { setupProblemText } from '@/frontend/features/setup/utils/setupProblem'
import { setupRuler } from '@/frontend/features/setup/utils/setupRuler'
import { useApp } from '@/frontend/hooks/app/useApp'
import { SetupUnitChoice } from './SetupUnitChoice'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupBodyStepProps {
  step: 'birth' | 'height' | 'weight' | 'target'
  draft: SetupDraft
  problem: SetupProblem | null
  onChange: SetupChange
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupBodyStep({ step, draft, problem, onChange }: SetupBodyStepProps): ReactElement {
  const app = useApp()
  const { t, user } = app
  const field = SETUP_FIELDS[step]
  const shown = { ...draft, ...startOf(step, draft) }
  const title = t(`setup.ask.${step}`)
  const input = {
    look: 'asked',
    label: title,
    onChange: (value: number | null) => onChange({ [field]: value }),
  } as const
  return (
    <SetupStepView title={title}>
      <div
        className="grid justify-items-center pt-[5vh] [--ruler-gap:26px] [--ruler-long:42px] [--ruler-short:26px] [--ruler-text:1rem]"
        data-field={field}
      >
        <div>
          {step === 'birth' && <UiNumberField {...input} value={shown.birthYear} />}
          {step === 'height' && <BodyHeightField {...input} isQuiet cm={shown.heightCm} />}
          {(step === 'weight' || step === 'target') && <BodyWeightField {...input} kg={shown[SETUP_FIELDS[step]]} />}
        </div>
        <UiRuler {...setupRuler(step, shown, user.unitSystem === 'imperial', input.onChange)} />
        <p className="mt-6 min-h-[1.5em] text-center text-danger" role="alert">
          {problem?.field === field ? setupProblemText(step, shown, app) : undefined}
        </p>
        {(step === 'height' || step === 'weight') && <SetupUnitChoice />}
      </div>
    </SetupStepView>
  )
}
