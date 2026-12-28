import type { T } from '@/i18n'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import { invalidate } from './ask'
import type { Resource } from './dependsOn'

interface Change<Answer> {
  changed: Resource
  work: () => Promise<Answer>
  /** left out where the screen itself shows what happened */
  done?: string
  /** the thing it happened to, by its name */
  about?: string
  /** of what happened */
  icon?: string
  /** the way back, offered with `done`; left out when there is none */
  undo?: ((answer: Answer) => Promise<unknown>) | undefined
}

// Answers whether it worked.
export type DoChange = <Answer>(change: Change<Answer>) => Promise<boolean>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// At once, without a question, and what can be taken back offers Undo.
export function useChange(): DoChange {
  const { t } = useApp()
  return (change) => makeChange(change, t)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function makeChange<Answer>(change: Change<Answer>, t: T): Promise<boolean> {
  const { changed, work, done, about, icon, undo } = change
  try {
    const answer = await work()
    invalidate(changed)
    const takeBack = (): void => {
      if (undo) void makeChange({ changed, work: () => undo(answer) }, t)
    }
    if (done) toast(done, { about, icon, action: undo && undoAction(t, takeBack) })
    return true
  } catch (error) {
    toast(errorText(error, t), { bad: true })
    return false
  }
}
