import { useCallback, useEffect, useRef } from 'react'
import { profile, type ProfileInput, type User } from '@/contracts/profile'
import { ask, invalidate } from '@/page/api/ask'
import { errorText } from '@/page/format/errorText'
import { localISO } from '@/page/format/days'
import { tellCorrection } from './tellCorrection'
import { toast } from './toasts'
import { useApp } from './useApp'

const MOVES_NUMBERS = [
  'energyModel',
  'dayTargets',
  'dayStartHour',
  'mealSlots',
  'nutrientRefs',
  'weekStart',
] as const satisfies readonly (keyof User['settings'])[]

// What the plan rests on, and with it the target of a day.
const PLAN_FACTS = [
  'sex',
  'calcAs',
  'birthYear',
  'heightCm',
  'everyday',
  'trainingDays',
  'activityFactor',
  'measuredRestingKcal',
  'lifeStage',
] as const satisfies readonly (keyof ProfileInput)[]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withChange(user: User, { settings, ...facts }: ProfileInput): User {
  return { ...user, ...facts, settings: { ...user.settings, ...settings } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function movesNumbers({ settings = {}, ...facts }: ProfileInput): boolean {
  return Object.keys(facts).length > 0 || MOVES_NUMBERS.some((name) => name in settings)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function movesPlan({ settings = {}, ...facts }: ProfileInput): boolean {
  return PLAN_FACTS.some((name) => name in facts) || 'energyModel' in settings || 'dayTargets' in settings
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same fields as they are now, to put them back.
function valuesOf(user: User, { settings, ...facts }: ProfileInput): ProfileInput {
  const before = Object.fromEntries(Object.keys(facts).map((name) => [name, Reflect.get(user, name)]))
  if (!settings) return before
  const set = Object.fromEntries(Object.keys(settings).map((name) => [name, Reflect.get(user.settings, name)]))
  return { ...before, settings: set }
}
