import { useCallback, useEffect, useRef } from 'react'
import { profile, type ProfileInput, type User } from '@/contracts/profile'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { tellCorrection } from '@/page/app/tellCorrection'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { errorText } from '@/page/format/errorText'

const MOVES_NUMBERS = [
  'energyModel',
  'ownTargets',
  'weekdayKcal',
  'dayStartHour',
  'mealSlots',
  'nutrientRefs',
  'weekStart',
] as const satisfies readonly (keyof User['settings'])[]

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
function movesNumbers({ settings = {}, ...facts }: ProfileInput): boolean {
  return Object.keys(facts).length > 0 || MOVES_NUMBERS.some((name) => name in settings)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function movesPlan({ settings = {}, ...facts }: ProfileInput): boolean {
  return PLAN_FACTS.some((name) => name in facts) || 'energyModel' in settings
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function valuesOf(user: User, { settings, ...facts }: ProfileInput): ProfileInput {
  const before = Object.fromEntries(Object.keys(facts).map((name) => [name, Reflect.get(user, name)]))
  if (!settings) return before
  const set = Object.fromEntries(Object.keys(settings).map((name) => [name, Reflect.get(user.settings, name)]))
  return { ...before, settings: set }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function withChange(user: User, { settings, ...facts }: ProfileInput): User {
  return { ...user, ...facts, settings: { ...user.settings, ...settings } }
}
