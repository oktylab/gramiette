import type { ReactElement } from 'react'
import { Skeleton } from '@/components/ui'
import { CheckinAsk } from '@/features/progress'
import { SettingsPage } from '@/features/you/SettingsPage'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useTargetsToday } from '@/features/you/useTargetsToday'
import { useApp } from '@/page/app/useApp'
import { targetBody } from '@/rules/energy/targetBody'
import { targetRowOn } from '@/rules/energy/targetsOn'
import { NumbersByHand } from './numbers/NumbersByHand'
import { PlanForm } from './PlanForm'

// Where the person wants to go, what that asks for a day, and what the check-in says of it.
export function PlanPage(): ReactElement {
  const { user } = useApp()
  const { data: state } = useEnergyToday()
  const { data: targets } = useTargetsToday()
  const body = state?.ready ? targetBody(user, state) : null
  const isKnown = !!state && !!targets
  return (
    <SettingsPage id="plan">
      {!isKnown && (
        <>
          <Skeleton height={110} />
          <Skeleton height={260} />
        </>
      )}
      {isKnown && state.ready && body && (
        <>
          <CheckinAsk energy={state} />
          <PlanForm
            key={JSON.stringify([state.goal, state.current, user.settings.ownTargets])}
            state={state}
            body={body}
            isTypedRow={targetRowOn(targets.history, state.today)?.source === 'manual'}
          />
        </>
      )}
      {isKnown && !body && <NumbersByHand key={JSON.stringify(targets.base)} base={targets.base ?? {}} />}
    </SettingsPage>
  )
}
