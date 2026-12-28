'use client'
import { useSearchParams } from 'next/navigation'
import { type FormEvent, type ReactNode, useRef, useState } from 'react'
import { leaveField } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { ActivityStep } from './ActivityStep'
import { BodyStep } from './BodyStep'
import { bodyProblem, type Draft, goalProblem, type Problem, type SetDraft } from './draft'
import { GoalStep } from './GoalStep'
import { LanguageStep } from './LanguageStep'
import { ResultStep } from './ResultStep'
import { SetupFoot } from './SetupFoot'
import { SetupHead } from './SetupHead'
import { usePhonePrefs } from './usePhonePrefs'
import { useSetup } from './useSetup'
import { type Step, useSteps } from './useSteps'

const problemOf: Partial<Record<Step, (draft: Draft) => Problem | null>> = { body: bodyProblem, goal: goalProblem }

// Five short steps to the first target of a day. Opened again from the settings it leaves out the language.
export function SetupScreen(): ReactNode {
  const { user } = useApp()
  const isAgain = useSearchParams().get('from') === 'settings'
  usePhonePrefs(!isAgain && !user.settings.onboarded)
  const { draft, set, block, result, goal, paceProblem, today, saving, leave, finish } = useSetup(isAgain)
  const { step, at, count, isFirst, way, go } = useSteps(isAgain ? 1 : 0)
  const [problem, setProblem] = useState<Problem | null>(null)
  const body = useRef<HTMLDivElement>(null)

  function next(event: FormEvent): void {
    event.preventDefault()
    if (step === 'result') return paceProblem ? leaveField() : void finish()
    const found = problemOf[step]?.(draft) ?? null
    setProblem(found)
    if (!found) return go(1)
    body.current?.querySelector<HTMLElement>(`[data-field=${found.field}] :is(input, button)`)?.focus()
  }

  const change: SetDraft = (part) => {
    setProblem(null)
    set(part)
  }

  const missing = { language: false, body: false, activity: !draft.everyday, goal: !draft.goal, result: !result }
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
        {step === 'language' && <LanguageStep />}
        {step === 'body' && <BodyStep draft={draft} set={change} problem={problem} />}
        {step === 'activity' && <ActivityStep draft={draft} set={set} />}
        {step === 'goal' && <GoalStep draft={draft} set={change} block={block} problem={problem} />}
        {step === 'result' && result && (
          <ResultStep draft={draft} set={set} result={result} goal={goal} problem={paceProblem} today={today} />
        )}
      </div>
      <SetupFoot step={step} isAgain={isAgain} isDisabled={missing[step] || saving} />
    </form>
  )
}
