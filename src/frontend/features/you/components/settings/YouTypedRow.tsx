import { type FormEvent, type ReactElement, useState } from 'react'
import { UiRow, UiSheet, UiSheetFoot } from '@/frontend/components/ui'
import type { ProfileInput } from '@/shared/schemas/profile/profile'
import type { YouFigure, YouText } from '@/frontend/features/you/schemas/youSettings'
import { typedChange, typedProblem, typedText } from '@/frontend/features/you/utils/settings/youTyped'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouTypedField } from './YouTypedField'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouTypedRowProps {
  setting: YouText | YouFigure
  onChange: (change: ProfileInput) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouTypedRow({ setting, onChange }: YouTypedRowProps): ReactElement {
  const { t } = useApp()
  const { title, value } = setting
  const [draft, setDraft] = useState<{ value: string | number | null } | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const change = draft && typedChange(setting, draft.value)
  const wrong = draft && change && typedProblem(setting, draft.value, t)
  function close(): void {
    setDraft(null)
    setProblem(null)
    if (change && !wrong) onChange(change)
  }
  function finish(event: FormEvent): void {
    event.preventDefault()
    if (wrong) setProblem(wrong)
    else close()
  }
  return (
    <>
      <UiRow title={title} value={typedText(setting) ?? t('you.none')} hasChevron onClick={() => setDraft({ value })} />
      {draft && (
        <UiSheet isOpen onClose={close} title={title}>
          <form onSubmit={finish}>
            <YouTypedField
              setting={setting}
              value={draft.value}
              onChange={(next) => {
                setProblem(null)
                setDraft({ value: next })
              }}
            />
            {problem && (
              <p className="mt-12 text-center text-14 text-danger" role="alert">
                {problem}
              </p>
            )}
            <UiSheetFoot label={t('common.done')} />
          </form>
        </UiSheet>
      )}
    </>
  )
}
