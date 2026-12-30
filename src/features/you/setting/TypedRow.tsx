import { type FormEvent, type ReactElement, type ReactNode, useState } from 'react'
import { Item, Row, Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface TypedRowProps<V> {
  id: string
  title: string
  text: string | null
  value: V
  problemOf?: (value: V) => string | null
  onSave: (value: V) => void
  field: (value: V, type: (value: V) => void) => ReactNode
}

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
