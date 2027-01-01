import { useState } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import type { LibraryDraftLine, LibraryRecipeDraft } from '@/frontend/features/library/utils/libraryRecipeDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface RecipeWriting {
  draft: LibraryRecipeDraft
  change: (part: Partial<LibraryRecipeDraft>) => void
  putLine: (line: LibraryDraftLine) => void
  removeLine: (line: LibraryDraftLine) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useLibraryRecipeDraft(start: LibraryRecipeDraft): RecipeWriting {
  const { t } = useApp()
  const [draft, setDraft] = useState(start)
  const change = (part: Partial<LibraryRecipeDraft>): void => setDraft((now) => ({ ...now, ...part }))

  function putLine(line: LibraryDraftLine): void {
    setDraft((now) => {
      const isThere = now.lines.some(({ key }) => key === line.key)
      const lines = isThere ? now.lines.map((old) => (old.key === line.key ? line : old)) : [...now.lines, line]
      return { ...now, lines }
    })
  }

  function removeLine(line: LibraryDraftLine): void {
    const { lines } = draft
    change({ lines: lines.filter(({ key }) => key !== line.key) })
    noticeToasts.show(t('common.removed'), {
      about: line.name,
      icon: 'trash',
      action: { label: t('common.undo'), run: () => change({ lines }) },
    })
  }

  return { draft, change, putLine, removeLine }
}
