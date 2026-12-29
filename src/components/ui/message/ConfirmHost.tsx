'use client'
import { type ReactElement, useSyncExternalStore } from 'react'
import { questions } from '@/page/app/confirm'
import { Sheet } from '@/components/ui/sheet/Sheet'

export function ConfirmHost(): ReactElement | null {
  const question = useSyncExternalStore(questions.subscribe, questions.current, () => null)
  if (!question) return null
  const { title, text, action, cancel, danger, answer } = question
  return (
    <Sheet open onClose={() => answer(false)} title={title}>
      {text && <p className="muted mb-5">{text}</p>}
      <div className="grid gap-2">
        <button type="button" className={danger ? 'btn danger' : 'btn primary'} onClick={() => answer(true)}>
          {action}
        </button>
        <button type="button" className="btn plain dim" onClick={() => answer(false)}>
          {cancel}
        </button>
      </div>
    </Sheet>
  )
}
