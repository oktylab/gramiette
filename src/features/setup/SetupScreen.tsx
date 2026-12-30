'use client'
import { useSearchParams } from 'next/navigation'
import { type FormEvent, type ReactElement, useRef, useState } from 'react'
import { leaveField } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { isMoving } from '@/rules/energy/goal'
import type { Problem, SetDraft } from './draft/draft'
import { startOf } from './draft/startOf'
import { usePhonePrefs } from './draft/usePhonePrefs'
import { SetupFoot } from './SetupFoot'
import { SetupHead } from './SetupHead'
import { isOpen } from './isOpen'
import { problemOf } from './problemOf'
import { SetupStep } from './SetupStep'
import { useSetup } from './useSetup'
import { useSteps } from './useSteps'

// One question on each screen, up to the first target of a day. An answer that is one tap goes on by itself. Opened again
// from the settings it leaves out the welcome.
export function SetupScreen(): ReactElement {
  const { user } = useApp()
  const isAgain = useSearchParams().get('from') === 'settings'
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
