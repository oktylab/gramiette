import { type ReactElement, useState } from 'react'
import { UiSheet, UiSheetFoot, UiStepper } from '@/frontend/components/ui'
import { OWN_FACTOR } from '@/shared/config/energy/burn'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { User } from '@/shared/schemas/profile/profile'
import { useApp } from '@/frontend/hooks/app/useApp'
import { activityLevels, ownFactor } from '@/frontend/features/you/utils/youActivityLevels'
import type { Person } from '@/shared/calculations/energy/person'
import { YouActivityLevels } from './YouActivityLevels'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouActivitySheetProps {
  person: Person | null
  onDone: (activity: Pick<User, 'everyday' | 'activityFactor'>) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouActivitySheet({ person, onDone }: YouActivitySheetProps): ReactElement {
  const { t, user } = useApp()
  const [activity, setActivity] = useState<Pick<User, 'everyday' | 'activityFactor'>>(user)
  const { everyday, activityFactor } = activity
  const [typed, setTyped] = useState(activityFactor)
  const isTyped = typed !== null && typed !== activityFactor
  const factor = isTyped && activityFactor !== null ? ownFactor(typed) : activityFactor
  const done = (): void => onDone({ everyday, activityFactor: factor })

  function startOwn(): void {
    if (activityFactor !== null) return
    const cfg = energyConfig(user.settings.energyModel)
    const level = person && activityLevels(person, cfg).find((one) => one.everyday === everyday)
    const start = ownFactor(level?.factor ?? cfg.palSitting)
    setTyped(start)
    setActivity({ everyday, activityFactor: start })
  }

  return (
    <UiSheet isOpen onClose={done} title={t('activity.day')}>
      <YouActivityLevels
        person={person}
        everyday={everyday}
        factor={factor}
        onLevel={(level) => setActivity({ everyday: level, activityFactor: null })}
        onOwn={startOwn}
      />
      {factor !== null && (
        <div className="mt-12">
          <UiStepper value={typed} {...OWN_FACTOR} ariaLabel={t('activity.own')} onChange={setTyped} />
        </div>
      )}
      <UiSheetFoot label={t('common.done')} onGo={done} />
    </UiSheet>
  )
}
