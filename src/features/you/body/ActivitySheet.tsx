import { type ReactElement, useState } from 'react'
import { ActivityLevels } from '@/components/activity/ActivityLevels'
import { Sheet, SheetFoot, Stepper } from '@/components/ui'
import { OWN_FACTOR } from '@/config/energy/burn'
import { energyConfig } from '@/config/settings/energy'
import type { User } from '@/contracts/profile'
import { useApp } from '@/page/app/useApp'
import { activityLevels, ownFactor } from '@/rules/energy/activityLevels'
import type { Person } from '@/rules/energy/burn'

type Activity = Pick<User, 'everyday' | 'activityFactor'>

interface ActivitySheetProps {
  person: Person | null
  /** told what was chosen when the sheet closes */
  onDone: (activity: Activity) => void
}

// A normal day, or a factor of the person's own in its place.
export function ActivitySheet({ person, onDone }: ActivitySheetProps): ReactElement {
  const { t, user } = useApp()
  const [{ everyday, activityFactor }, setActivity] = useState<Activity>(user)
  const [typed, setTyped] = useState(activityFactor)
  // One that was not touched stays as it is, also between two steps.
  const isTyped = typed !== null && typed !== activityFactor
  const factor = isTyped && activityFactor !== null ? ownFactor(typed) : activityFactor
  const done = (): void => onDone({ everyday, activityFactor: factor })

  // From the level that was chosen on.
  function startOwn(): void {
    if (activityFactor !== null) return
    const cfg = energyConfig(user.settings.energyModel)
    const level = person && activityLevels(person, cfg).find((one) => one.everyday === everyday)
    const start = ownFactor(level?.factor ?? cfg.palSitting)
    setTyped(start)
    setActivity({ everyday, activityFactor: start })
  }

  return (
    <Sheet open onClose={done} title={t('activity.day')}>
      <ActivityLevels
        person={person}
        everyday={everyday}
        factor={factor}
        onLevel={(level) => setActivity({ everyday: level, activityFactor: null })}
        onOwn={startOwn}
      />
      {factor !== null && (
        <div className="mt-3">
          <Stepper value={typed} {...OWN_FACTOR} ariaLabel={t('activity.own')} onChange={setTyped} />
        </div>
      )}
      <SheetFoot label={t('you.done')} onGo={done} />
    </Sheet>
  )
}
