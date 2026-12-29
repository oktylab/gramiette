import { type Food, foods } from '@/contracts/foods'
import { ask } from '@/page/api/ask'
import type { toInput } from './foodDraft'
import type { Purpose } from './useFoodDraft'

export function sendFood(input: ReturnType<typeof toInput>, { editId, copyOf }: Purpose): Promise<{ food: Food }> {
  if (editId) return ask(foods.update, { params: { id: editId }, body: input })
  return ask(foods.save, { body: copyOf ? { ...input, copyOf } : input })
}
