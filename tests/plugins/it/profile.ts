import { profile, type User } from '@/contracts/profile'
import { it as base } from '../it'

/** `user()`: who the app knows */
export const it = base.extend('user', ({ app }) => async (): Promise<User> => {
  return (await app.ask(profile.get, {})).user
})
