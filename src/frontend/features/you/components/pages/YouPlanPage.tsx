import type { ReactElement } from 'react'
import { useBodyEnergy } from '@/frontend/hooks/body/useBodyEnergy'
import { YouNumbersByHand } from '@/frontend/features/you/components/plan/YouNumbersByHand'
import { useYouTargetsToday } from '@/frontend/features/you/hooks/useYouTargetsToday'
import { useApp } from '@/frontend/hooks/app/useApp'
import { targetBody } from '@/shared/calculations/energy/targetBody'
import { targetRowOn } from '@/shared/calculations/energy/dayTargets'
import { YouPlanForm } from '@/frontend/features/you/components/plan/YouPlanForm'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouPlanPageProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouPlanPage(_props: YouPlanPageProps): ReactElement {
  const { user } = useApp()
  const state = useBodyEnergy()
  const { base, history } = useYouTargetsToday()
  const body = state.ready ? targetBody(user, state) : null
  return state.ready && body ? (
    <YouPlanForm
      key={JSON.stringify([state.goal, state.current, user.settings.ownTargets])}
      state={state}
      body={body}
      isTypedRow={targetRowOn(history, state.today)?.source === 'manual'}
    />
  ) : (
    <YouNumbersByHand key={JSON.stringify(base)} base={base ?? {}} />
  )
}
