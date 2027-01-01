import type { ReactElement } from 'react'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import { round10 } from '@/shared/utils/numbers'
import type { SetupChange, SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { setupPerson } from '@/frontend/features/setup/utils/setupResult'
import { UiChoice } from '@/frontend/components/ui'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'
import { useApp } from '@/frontend/hooks/app/useApp'
import { firstGuess } from '@/shared/calculations/energy/firstGuess'
import { SetupStepView } from './SetupStepView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupTrainingStepProps {
  draft: SetupDraft
  today: string
  onChange: SetupChange
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupTrainingStep({ draft, today, onChange }: SetupTrainingStepProps): ReactElement {
  const { t, fmt, user } = useApp()
  const person = setupPerson(draft, user, today)
  const training = person ? firstGuess(person, energyConfig(user.settings.energyModel)).training : 0
  return (
    <SetupStepView title={t('setup.ask.training')}>
      <UiChoice
        look="rounds"
        label={t('setup.ask.training')}
        options={uiChoices(
          Array.from({ length: 8 }, (_, days) => ({ value: days, label: days })),
          draft.trainingDays,
          (trainingDays) => onChange({ trainingDays }),
        )}
      />
      <p className="mt-10 min-h-[1.5em] text-center text-label-2 tabular-nums">
        {training > 0 && t('activity.training.adds', { v: fmt.energy(round10(training)) })}
      </p>
    </SetupStepView>
  )
}
