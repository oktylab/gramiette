import { useApp } from '@/page/app/useApp'
import type { Resource } from './dependsOn'
import { makeChange } from './makeChange'

export interface Change<Answer> {
  changed: Resource
  work: () => Promise<Answer>
  done?: string
  about?: string
  icon?: string
  undo?: ((answer: Answer) => Promise<unknown>) | undefined
}

type DoChange = <Answer>(change: Change<Answer>) => Promise<boolean>

export function useChange(): DoChange {
  const { t } = useApp()
  return (change) => makeChange(change, t)
}
