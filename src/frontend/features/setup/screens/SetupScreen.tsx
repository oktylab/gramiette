'use client'

import { type FormEvent, type ReactElement, useRef, useState } from 'react'
import type { SetupChange, SetupProblem } from '@/frontend/features/setup/schemas/setupDraft'
import { startOf } from '@/frontend/features/setup/utils/setupDraft'
import { isUnanswered, problemOn } from '@/frontend/features/setup/utils/setupProblem'
import { useSetupPhonePrefs } from '@/frontend/features/setup/hooks/useSetupPhonePrefs'
import { useSetup } from '@/frontend/features/setup/hooks/useSetup'
import { SetupFoot } from '@/frontend/features/setup/components/steps/SetupFoot'
import { SetupHead } from '@/frontend/features/setup/components/steps/SetupHead'
import { SetupStep } from '@/frontend/features/setup/components/steps/SetupStep'
import { useSetupSteps } from '@/frontend/features/setup/hooks/useSetupSteps'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { useApp } from '@/frontend/hooks/app/useApp'
import { isMoving } from '@/shared/calculations/energy/goal'
import { leaveField } from '@/frontend/services/ui/uiLeaveField'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface SetupScreenProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function SetupScreen(_props: SetupScreenProps): ReactElement {
  const { user } = useApp()
  const isAgain = useAppQuery().get('from') === 'settings'
  useSetupPhonePrefs(!isAgain && !user.settings.onboarded)
  const setup = useSetup(isAgain)
  const { draft, set, result, paceProblem, isBusy, leave, finish } = setup
  const { step, at, count, isFirst, way, go } = useSetupSteps(isAgain ? 1 : 0, !draft.goal || isMoving(draft.goal))
  const [problem, setProblem] = useState<SetupProblem | null>(null)
  const body = useRef<HTMLDivElement>(null)

  function next(event: FormEvent): void {
    event.preventDefault()
    if (step === 'result') return paceProblem ? leaveField() : void finish()
    const start = startOf(step, draft)
    const found = problemOn(step, { ...draft, ...start })
    setProblem(found)
    if (found) return body.current?.querySelector<HTMLElement>('input')?.focus()
    set(start)
    go(1)
  }

  const change: SetupChange = (part) => {
    setProblem(null)
    set(part)
  }
  const pick: SetupChange = (part) => {
    change(part)
    go(1)
  }

  return (
    <main className="mx-auto max-w-520 pt-[calc(var(--spacing-safe-t)+10px)] pr-[calc(var(--spacing-edge)+var(--spacing-safe-r))] pl-[calc(var(--spacing-edge)+var(--spacing-safe-l))] low:max-w-860 desk:pt-[max(24px,calc(50dvh-400px))]">
      <form
        className="flex min-h-[calc(100dvh-var(--spacing-safe-t)-10px)] flex-col desk:min-h-[min(760px,calc(100dvh-40px))]"
        onSubmit={next}
        noValidate
      >
        <SetupHead
          at={at}
          count={count}
          onBack={isFirst ? undefined : () => go(-1)}
          onClose={isAgain ? () => void leave() : undefined}
          onSkip={isAgain ? undefined : () => void leave()}
        />
        <div
          key={step}
          ref={body}
          className="flex-1 animate-setup-step pt-24 pb-28 low:pt-10 low:pb-14"
          style={{ '--dir': way }}
        >
          <SetupStep step={step} answers={setup} problem={problem} onChange={change} onPick={pick} />
        </div>
        <SetupFoot
          step={step}
          isAgain={isAgain}
          isDisabled={isBusy || (step === 'result' && !result)}
          isHidden={isUnanswered(step, draft)}
        />
      </form>
    </main>
  )
}
