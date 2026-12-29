import type { ProfileInput, User } from '@/contracts/profile'

export function withChange(user: User, { settings, ...facts }: ProfileInput): User {
  return { ...user, ...facts, settings: { ...user.settings, ...settings } }
}
