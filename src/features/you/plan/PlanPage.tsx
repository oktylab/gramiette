import type { ReactElement } from 'react'
import { useEnergyToday } from '@/features/you/useEnergyToday'
import { useTargetsToday } from '@/features/you/useTargetsToday'
import { useApp } from '@/page/app/useApp'
import { targetBody } from '@/rules/energy/targetBody'
import { targetRowOn } from '@/rules/energy/targetsOn'
import { NumbersByHand } from './numbers/NumbersByHand'
import { PlanForm } from './PlanForm'

// Where the person wants to go, and what that asks for a day.
export function PlanPage(): ReactElement {
  const { user } = useApp()
  const state = useEnergyToday()
  const { base, history } = useTargetsToday()
  const body = state.ready ? targetBody(user, state) : null
  return state.ready && body ? (
    <PlanForm
      key={JSON.stringify([state.goal, state.current, user.settings.ownTargets])}
      state={state}
      body={body}
      isTypedRow={targetRowOn(history, state.today)?.source === 'manual'}
    />
  ) : (
    <NumbersByHand key={JSON.stringify(base)} base={base ?? {}} />
  )
}
