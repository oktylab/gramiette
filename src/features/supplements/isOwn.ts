import type { Supplement } from '@/contracts/supplements'

// Written by the person from its label, not one of the app's list.
export function isOwn({ source, ownerId }: Supplement): boolean {
  return source === 'user' && ownerId !== null
}
