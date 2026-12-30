import type { ReactElement } from 'react'
import { energyConfig } from '@/config/settings/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import { type Draft, personOf, type SetDraft } from '@/features/setup/draft/draft'
import { useApp } from '@/page/app/useApp'
import { firstGuess } from '@/rules/energy/burn'
import { round10 } from '@/rules/energy/propose'
import { StepView } from './StepView'

// None to seven days a week, and what they add to a day.
export function TrainingStep({ draft, set }: { draft: Draft; set: SetDraft }): ReactElement {
  const { t, fmt, user } = useApp()
  const person = personOf(draft, user)
  const training = person ? firstGuess(person, energyConfig(user.settings.energyModel)).training : 0
  return (
    <StepView title={t('setup.ask.training')}>
      <div className="su-days" role="radiogroup" aria-label={t('setup.ask.training')}>
        {Array.from({ length: DAYS_A_WEEK + 1 }, (_, days) => (
          <button
            key={days}
            type="button"
            role="radio"
            aria-checked={days === draft.trainingDays}
            className="num"
            onClick={() => set({ trainingDays: days })}
          >
            {days}
          </button>
        ))}
      </div>
      <p className="su-adds num">{training > 0 && t('activity.training.adds', { v: fmt.energy(round10(training)) })}</p>
    </StepView>
  )
}
