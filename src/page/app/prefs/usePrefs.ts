import { useCallback, useEffect, useRef } from 'react'
import { profile, type ProfileInput } from '@/contracts/profile'
import { ask, invalidate } from '@/page/api/ask'
import { errorText } from '@/page/format/errorText'
import { localISO } from '@/page/format/days'
import { tellCorrection } from '@/page/app/tellCorrection'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { movesNumbers } from './movesNumbers'
import { movesPlan } from './movesPlan'
import { valuesOf } from './valuesOf'
import { withChange } from './withChange'

// Saves what the person changes about themselves or the app. It shows at once; when it cannot be saved, what is really
// stored comes back. Answers whether it was saved. A target that rests on a changed fact follows, and is told with a way
// back; `keepsTarget` is for a screen that sets the target itself.
export function usePrefs({ keepsTarget = false } = {}): (change: ProfileInput) => Promise<boolean> {
  const { user, setUser, t, fmt } = useApp()
  const newest = useRef(user)
  useEffect(() => {
    newest.current = user
  }, [user])

  return useCallback(
    async function save(change: ProfileInput, isUndo = false): Promise<boolean> {
      const before = newest.current
      const shown = withChange(before, change)
      newest.current = shown
      setUser(shown)
      try {
        const saved =
          keepsTarget || isUndo || !movesPlan(change)
            ? { ...(await ask(profile.change, { body: change })), target: null }
            : await ask(profile.correct, { query: { date: localISO() }, body: change })
        // A change made since then gets an answer of its own.
        if (newest.current === shown) setUser(saved.user)
        if (movesNumbers(change)) invalidate(profile)
        if (saved.target) tellCorrection(saved.target, { t, fmt }, () => save(valuesOf(before, change), true))
        return true
      } catch (error) {
        const stored = await ask(profile.get, {}).catch(() => null)
        if (stored) setUser(stored.user)
        toast(errorText(error, t), { bad: true })
        return false
      }
    },
    [setUser, t, fmt, keepsTarget],
  )
}
