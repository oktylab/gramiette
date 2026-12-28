import { type SupplementAdvice, supplementGuide } from '@/contracts/supplementGuide'
import { useAnswer } from '@/page/api/useAnswer'

// What is known of a product, and what that many servings on that day would run into. A product the guide does not know
// has nothing: that is not the same as safe.
export function useGuide(id: string, date: string, servings: number | null): SupplementAdvice | undefined {
  return useAnswer(supplementGuide.get, servings ? { params: { id }, query: { date, servings } } : null).data
}
