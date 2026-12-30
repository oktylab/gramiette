import { useState } from 'react'
import { z } from 'zod'
import { type Food, foods } from '@/contracts/foods'
import { ApiError } from '@/page/api/ApiError'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import { type Draft, toInput } from './foodDraft'

const Taken = z.object({ foodId: z.string().optional() })

export interface DraftProps {
  draft: Draft
  onChange: (change: Partial<Draft>) => void
}

export interface Purpose {
  editId: string | null
  copyOf: string | null
}

interface Problem {
  text: string
  foodId?: string
}

interface FoodDraft {
  draft: Draft
  change: (change: Partial<Draft>) => void
  isBusy: boolean
  problem: Problem | null
  save: () => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
      const { food } = await sendFood(input, purpose)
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
function sendFood(input: ReturnType<typeof toInput>, { editId, copyOf }: Purpose): Promise<{ food: Food }> {
  if (editId) return ask(foods.update, { params: { id: editId }, body: input })
  return ask(foods.save, { body: copyOf ? { ...input, copyOf } : input })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function takenBy(error: unknown): string | undefined | null {
  if (!(error instanceof ApiError) || error.code !== 'barcode_exists') return null
  return Taken.catch({}).parse(error.details).foodId
}
