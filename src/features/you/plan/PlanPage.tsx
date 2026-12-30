import type { ReactElement } from 'react'
import { useEnergy } from '@/components/energy/useEnergy'
import { NumbersByHand } from '@/features/you/targets/NumbersByHand'
import { useTargetsToday } from '@/features/you/targets/useTargetsToday'
import { useApp } from '@/page/app/useApp'
import { targetBody } from '@/rules/energy/targets/corrections'
import { targetRowOn } from '@/rules/energy/targets/targetsOn'
import { PlanForm } from './PlanForm'

export function PlanPage(): ReactElement {
  const { user } = useApp()
  const state = useEnergy()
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
