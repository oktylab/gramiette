import { useState } from 'react'
import { z } from 'zod'
import { type Food, foods } from '@/contracts/foods'
import { ApiError } from '@/page/api/ApiError'
import { ask, invalidate } from '@/page/api/ask'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import { type Draft, toInput } from './foodDraft'

export interface DraftProps {
  draft: Draft
  onChange: (change: Partial<Draft>) => void
}

// Where the draft goes: into a new food, or into this one.
export interface Purpose {
  editId: string | null
  /** the food it was filled in from: the new one may share its barcode */
  copyOf: string | null
}

interface Problem {
  text: string
  /** the food that has this barcode already */
  foodId?: string
}

interface FoodDraft {
  draft: Draft
  change: (change: Partial<Draft>) => void
  isBusy: boolean
  problem: Problem | null
  save: () => Promise<void>
}

const Taken = z.object({ foodId: z.string().optional() })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What goes wrong stands above the button and not at the bottom, because it is about what was typed.
export function useFoodDraft(first: Draft, purpose: Purpose, onSaved: (food: Food) => void): FoodDraft {
  const { t, user } = useApp()
  const [draft, setDraft] = useState(first)
  const [isBusy, setBusy] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)

  async function save(): Promise<void> {
    setBusy(true)
    setProblem(null)
    try {
      const input = toInput(draft, user.energyUnit === 'kj', t('food.portion'))
      const { food } = await send(input, purpose)
      invalidate(foods)
      onSaved(food)
    } catch (error) {
      const foodId = takenBy(error)
      setProblem(foodId === null ? { text: errorText(error, t, user.locale) } : { text: t('food.exists'), foodId })
    } finally {
      setBusy(false)
    }
  }

  return { draft, change: (change) => setDraft((typed) => ({ ...typed, ...change })), isBusy, problem, save }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function send(input: ReturnType<typeof toInput>, { editId, copyOf }: Purpose): Promise<{ food: Food }> {
  if (editId) return ask(foods.update, { params: { id: editId }, body: input })
  return ask(foods.save, { body: copyOf ? { ...input, copyOf } : input })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// null: it went wrong for another reason than the barcode.
function takenBy(error: unknown): string | undefined | null {
  if (!(error instanceof ApiError) || error.code !== 'barcode_exists') return null
  return Taken.catch({}).parse(error.details).foodId
}
