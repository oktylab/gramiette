import { useCallback, useEffect, useState } from 'react'
import { profile, type User } from '@/contracts/profile'
import { ApiError } from '@/page/api/ApiError'
import { ask } from '@/page/api/ask'
import { setDayStart } from '@/page/format/days'

interface Profile {
  user: User | null
  setUser: (user: User) => void
  /** why there is none */
  failed: ApiError | null
}

export function useProfile(): Profile {
  const [user, setShown] = useState<User | null>(null)
  const [failed, setFailed] = useState<ApiError | null>(null)
  // Which day it is depends on the person, so that is known before a screen asks.
  const setUser = useCallback((next: User): void => {
    setDayStart(next.settings.dayStartHour)
    setShown(next)
  }, [])
  useEffect(() => {
    ask(profile.get, {}).then(
      (answer) => setUser(answer.user),
      (error: unknown) => setFailed(error instanceof ApiError ? error : new ApiError(0, 'unreachable', String(error))),
    )
  }, [setUser])
  return { user, setUser, failed }
}
