import type { MessageKey } from '@/i18n'

export function photoProblem(error: unknown): MessageKey {
  const reason = error instanceof Error ? error.message : String(error)
  if (reason.includes('denied')) return 'food.camera.denied'
  return reason.includes('camera') ? 'food.camera.unavailable' : 'food.photo.unreadable'
}
