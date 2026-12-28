import type { Where } from '@/components/food'

// What useWhere reads again on the next page.
export function whereQuery({ date, meal }: Where): string {
  return `date=${date}&meal=${encodeURIComponent(meal)}`
}
