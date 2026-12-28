import { useState } from 'react'
import { type LogCall, logCalls, type Where } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import { mealName } from '@/page/format/mealName'

interface LogTo {
  /** "Add to Lunch" */
  label: string
  isBusy: boolean
  /** `about`: what it is, by its name; answers whether it worked */
  log: (calls: LogCall[], about: string) => Promise<boolean>
}

// Several writes with one toast, "Added to Lunch", and Undo for all of them.
export function useLogTo({ meal }: Where): LogTo {
  const { t, user } = useApp()
  const [isBusy, setBusy] = useState(false)
  const name = mealName(user, meal, t)

  async function log(calls: LogCall[], about: string): Promise<boolean> {
    setBusy(true)
    const isLogged = await logCalls(calls, { about, done: t('food.addedTo', { meal: name }) }, t)
    setBusy(false)
    return isLogged
  }

  return { label: t('food.logTo', { meal: name }), isBusy, log }
}
