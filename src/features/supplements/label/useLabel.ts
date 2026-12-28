import { useState } from 'react'
import { toast, undoAction } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import type { Label, LabelRow } from './label'

export interface LabelDraft {
  label: Label
  set: (change: Partial<Label>) => void
  /** adds the row, or changes the one with its key; one without a name is not kept */
  keepRow: (row: LabelRow) => void
  dropRow: (row: LabelRow) => void
}

export function useLabel(start: Label): LabelDraft {
  const { t } = useApp()
  const [label, setLabel] = useState(start)
  const set = (change: Partial<Label>): void => setLabel((now) => ({ ...now, ...change }))

  function keepRow(row: LabelRow): void {
    if (!row.name.trim()) return
    setLabel((now) => {
      const isKnown = now.rows.some((known) => known.key === row.key)
      const rows = isKnown ? now.rows.map((known) => (known.key === row.key ? row : known)) : [...now.rows, row]
      return { ...now, rows }
    })
  }

  function dropRow({ key, name }: LabelRow): void {
    const { rows } = label
    if (!rows.some((row) => row.key === key)) return
    set({ rows: rows.filter((row) => row.key !== key) })
    toast(t('common.removed'), { about: name, icon: 'trash', action: undoAction(t, () => set({ rows })) })
  }

  return { label, set, keepRow, dropRow }
}
