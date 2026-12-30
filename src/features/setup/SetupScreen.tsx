'use client'
import { type FormEvent, type ReactElement, useRef, useState } from 'react'
import { leaveField } from '@/components/ui'
import { type Problem, type SetDraft, startOf } from '@/features/setup/draft/draft'
import { isOpen, problemOf } from '@/features/setup/draft/problemOf'
import { usePhonePrefs } from '@/features/setup/draft/usePhonePrefs'
import { useSetup } from '@/features/setup/draft/useSetup'
import { SetupFoot } from '@/features/setup/steps/SetupFoot'
import { SetupHead } from '@/features/setup/steps/SetupHead'
import { SetupStep } from '@/features/setup/steps/SetupStep'
import { useSteps } from '@/features/setup/steps/useSteps'
import { useQuery } from '@/page/address/useQuery'
import { useApp } from '@/page/app/useApp'
import { isMoving } from '@/rules/energy/plan/goal'

export function SetupScreen(): ReactElement {
  const { user } = useApp()
  const isAgain = useQuery().get('from') === 'settings'
  usePhonePrefs(!isAgain && !user.settings.onboarded)
  const setup = useSetup(isAgain)
  const { draft, set, result, paceProblem, saving, leave, finish } = setup
  const { step, at, count, isFirst, way, go } = useSteps(isAgain ? 1 : 0, !draft.goal || isMoving(draft.goal))
  const [problem, setProblem] = useState<Problem | null>(null)
  const body = useRef<HTMLDivElement>(null)

  function next(event: FormEvent): void {
    event.preventDefault()
    if (step === 'result') return paceProblem ? leaveField() : void finish()
    const start = startOf(step, draft)
    const found = problemOf(step, { ...draft, ...start })
    setProblem(found)
    if (found) return body.current?.querySelector<HTMLElement>('input')?.focus()
    set(start)
    go(1)
  }

  const change: SetDraft = (part) => {
    setProblem(null)
    set(part)
  }
  const pick: SetDraft = (part) => {
    change(part)
    go(1)
  }

  return (
    <form className="su" onSubmit={next} noValidate>
      <SetupHead
        at={at}
        count={count}
        onBack={isFirst ? undefined : () => go(-1)}
        onClose={isAgain ? () => void leave() : undefined}
        onSkip={isAgain ? undefined : () => void leave()}
      />
      <div key={step} ref={body} className="su-body" style={{ '--dir': way }}>
        <SetupStep step={step} draft={draft} problem={problem} set={change} onPick={pick} setup={setup} />
      </div>
      <SetupFoot
        step={step}
        isAgain={isAgain}
        isDisabled={saving || (step === 'result' && !result)}
        isHidden={isOpen(step, draft)}
      />
    </form>
  )
}
