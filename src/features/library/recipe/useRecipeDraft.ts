import { useState } from 'react'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import type { Draft, DraftLine } from './recipeDraft'

export interface RecipeDraft {
  draft: Draft
  change: (part: Partial<Draft>) => void
  /** in the place of the line with its key, or at the end */
  putLine: (line: DraftLine) => void
  removeLine: (line: DraftLine) => void
}

export function useRecipeDraft(start: Draft): RecipeDraft {
  const { t } = useApp()
  const [draft, setDraft] = useState(start)
  const change = (part: Partial<Draft>): void => setDraft((now) => ({ ...now, ...part }))

  function putLine(line: DraftLine): void {
    setDraft((now) => {
      const isThere = now.lines.some(({ key }) => key === line.key)
      const lines = isThere ? now.lines.map((old) => (old.key === line.key ? line : old)) : [...now.lines, line]
      return { ...now, lines }
    })
  }

  function removeLine(line: DraftLine): void {
    const { lines } = draft
    change({ lines: lines.filter(({ key }) => key !== line.key) })
    toast(t('common.removed'), {
      about: line.name,
      icon: 'trash',
      action: undoAction(t, () => change({ lines })),
    })
  }

  return { draft, change, putLine, removeLine }
}
