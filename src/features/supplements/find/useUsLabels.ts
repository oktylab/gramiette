import { useState } from 'react'
import { type FoundLabel, supplementLabels } from '@/contracts/supplementLabels'
import { supplements } from '@/contracts/supplements'
import { ask, invalidate } from '@/page/api/ask'
import { useSave } from '@/page/api/useSave'

export interface UsLabels {
  /** null until these words were searched for */
  found: FoundLabel[] | null
  isBusy: boolean
  search: () => Promise<void>
  /** copies the label into the app's list, then picks it */
  take: (labelId: string) => Promise<void>
}

// The US label database, asked by a button and never for every letter.
export function useUsLabels(words: string, onPick: (supplementId: string) => void): UsLabels {
  const { saving, save } = useSave()
  const [answer, setAnswer] = useState<{ words: string; items: FoundLabel[] } | null>(null)
  return {
    found: answer?.words === words ? answer.items : null,
    isBusy: saving,
    search: () =>
      save(async () => {
        const { items } = await ask(supplementLabels.list, { query: { q: words } })
        setAnswer({ words, items })
      }),
    take: (labelId) =>
      save(async () => {
        const { supplement } = await ask(supplementLabels.save, { params: { labelId } })
        invalidate(supplements)
        onPick(supplement.id)
      }),
  }
}
