import type { MessageKey } from '@/i18n'

// What a person can do about it: allow the camera, or take another picture. The messages are the ones of
// ScanActivity.java.
export function photoProblem(error: unknown): MessageKey {
  const reason = error instanceof Error ? error.message : String(error)
  if (reason.includes('denied')) return 'food.camera.denied'
  return reason.includes('camera') ? 'food.camera.unavailable' : 'food.photo.unreadable'
}
