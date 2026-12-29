import type { ProfileInput, User } from '@/contracts/profile'

// The same fields as they are now, to put them back.
export function valuesOf(user: User, { settings, ...facts }: ProfileInput): ProfileInput {
  const before = Object.fromEntries(Object.keys(facts).map((name) => [name, Reflect.get(user, name)]))
  if (!settings) return before
  const set = Object.fromEntries(Object.keys(settings).map((name) => [name, Reflect.get(user.settings, name)]))
  return { ...before, settings: set }
}
