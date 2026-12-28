import { openScope } from '@/entrypoints/api/database'
import { ProfileService } from '@/services/profile/ProfileService'
import type { Caller } from './routes'

// What a handler starts from: the scope of this request, and the one person who uses this phone.
export async function caller(): Promise<Caller> {
  const scope = await openScope()
  return { scope, user: await scope.use(ProfileService).get() }
}
