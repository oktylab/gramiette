import type { ReactElement } from 'react'
import { ActivityLevels } from '@/components/activity/ActivityLevels'
import { Stepper } from '@/components/ui'
import { energyConfig } from '@/config/settings/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import { useApp } from '@/page/app/useApp'
import { firstGuess } from '@/rules/energy/burn'
import { round10 } from '@/rules/energy/propose'
import { type Draft, personOf, type SetDraft } from '@/features/setup/draft/draft'
import { StepView } from './StepView'

export function ActivityStep({ draft, set }: { draft: Draft; set: SetDraft }): ReactElement {
  const { t, fmt, user } = useApp()
  const person = personOf(draft, user)
  const training = person ? firstGuess(person, energyConfig(user.settings.energyModel)).training : 0
  return (
    <StepView title={t('setup.activity')}>
      <ActivityLevels
        person={person}
        everyday={draft.everyday}
        factor={draft.activityFactor}
        onLevel={(everyday) => set({ everyday, activityFactor: null })}
      />
      <div className="su-line mt-[18px]">
        <span className="min-w-0">
          {t('setup.training')}
          {training > 0 && (
            <span className="small muted num block">
              {t('activity.training.adds', { v: fmt.energy(round10(training)) })}
            </span>
          )}
        </span>
        <Stepper
          value={draft.trainingDays}
          min={0}
          max={DAYS_A_WEEK}
          onChange={(days) => set({ trainingDays: Math.min(DAYS_A_WEEK, Math.round(days ?? 0)) })}
          ariaLabel={t('setup.training')}
        />
      </div>
    </StepView>
  )
}
