import { type FormEvent, type ReactElement, type ReactNode, useState } from 'react'
import { Item } from '@/components/settings/Item'
import { Row, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface TypedRowProps<V> {
  id: string
  title: string
  /** as it is read; without one it is not set */
  text: string | null
  value: V
  /** why it cannot be kept, in words */
  problemOf?: (value: V) => string | null
  onSave: (value: V) => void
  field: (value: V, type: (value: V) => void) => ReactNode
}

// What it is now, and a sheet with its field. What was typed is kept however the sheet is closed, unless it cannot be.
export function TypedRow<V>({ id, title, text, value, problemOf, onSave, field }: TypedRowProps<V>): ReactElement {
  const { t } = useApp()
  const [draft, setDraft] = useState<{ value: V } | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  function close(): void {
    setDraft(null)
    setProblem(null)
    if (draft && draft.value !== value && !problemOf?.(draft.value)) onSave(draft.value)
  }
  function finish(event: FormEvent): void {
    event.preventDefault()
    const wrong = draft && draft.value !== value ? (problemOf?.(draft.value) ?? null) : null
    if (wrong) setProblem(wrong)
    else close()
  }
  return (
    <Item id={id}>
      <Row title={title} value={text ?? t('you.none')} chevron onClick={() => setDraft({ value })} />
      {draft && (
        <Sheet open onClose={close} title={title}>
          <form onSubmit={finish}>
            {field(draft.value, (next) => {
              setProblem(null)
              setDraft({ value: next })
            })}
            {problem && (
              <p className="wrong" role="alert">
                {problem}
              </p>
            )}
            <div className="sheet-foot">
              <button type="submit" className="btn primary">
                {t('you.done')}
              </button>
            </div>
          </form>
        </Sheet>
      )}
    </Item>
  )
}
