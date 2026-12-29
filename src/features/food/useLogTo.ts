import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import { type LogCall, logCalls, type Where } from '@/components/food'
import { addFood } from '@/page/app/add/addFood'
import { useAddFood } from '@/page/app/add/useAddFood'
import { useApp } from '@/page/app/useApp'
import { goHome } from '@/page/gestures/pages/goHome'
import { isTask } from '@/page/gestures/pages/tabs'
import { mealName } from '@/page/format/mealName'

interface LogTo {
  /** "Add to Lunch" */
  label: string
  isBusy: boolean
  /** `about`: what it is, by its name; answers whether it worked */
  log: (calls: LogCall[], about: string) => Promise<boolean>
}

// One toast for all that is written, "Added to Lunch", and one Undo. With that a page that is one task is done, and so
// is the sheet that adds food; anywhere else `onDone` closes what was open.
export function useLogTo({ date, meal }: Where, onDone?: () => void): LogTo {
  const { t, user } = useApp()
  const router = useRouter()
  const isAdding = useAddFood() !== null
  const isEnd = isTask(usePathname()) || isAdding
  const [isBusy, setBusy] = useState(false)
  const name = mealName(user, meal, t)

  async function log(calls: LogCall[], about: string): Promise<boolean> {
    setBusy(true)
    const isLogged = await logCalls(calls, { about, done: t('food.addedTo', { meal: name }) }, t)
    setBusy(false)
    if (isLogged && isEnd) {
      addFood.close()
      goHome(router, date)
    } else if (isLogged) onDone?.()
    return isLogged
  }

  return { label: t('food.logTo', { meal: name }), isBusy, log }
}
