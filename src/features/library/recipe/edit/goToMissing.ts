import type { missingOf } from './recipeDraft'

// To the field of what a recipe still needs, or straight to the search for a food.
export function goToMissing(form: HTMLElement | null, missing: ReturnType<typeof missingOf>): void {
  const place = form?.querySelector(`[data-needs="${missing}"]`)
  place?.querySelector('input')?.focus()
  place?.querySelector<HTMLButtonElement>(':scope > button')?.click()
}
