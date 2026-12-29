import { useApp } from '@/page/app/useApp'
import type { Resource } from './dependsOn'
import { makeChange } from './makeChange'

export interface Change<Answer> {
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

// At once, without a question, and what can be taken back offers Undo.
export function useChange(): DoChange {
  const { t } = useApp()
  return (change) => makeChange(change, t)
}
