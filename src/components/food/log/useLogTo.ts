import { useState } from 'react'
import { usePath } from '@/page/address/usePath'
import { addFood } from '@/page/app/addFood'
import { useAddFood } from '@/page/app/useAddFood'
import { useApp } from '@/page/app/useApp'
import { mealName } from '@/page/format/mealName'
import { goHome } from '@/page/gestures/pages/goBack'
import { isTask } from '@/page/gestures/pages/tabs'
import type { Where } from './entry'
import { type LogCall, logCalls } from './logFood'

interface LogTo {
  label: string
  isBusy: boolean
  log: (calls: LogCall[], about: string) => Promise<boolean>
}

export function useLogTo({ date, meal }: Where, onDone?: () => void): LogTo {
  const { t, user } = useApp()
  const isAdding = useAddFood() !== null
  const isEnd = isTask(usePath()) || isAdding
  const [isBusy, setBusy] = useState(false)
  const name = mealName(user, meal, t)

  async function log(calls: LogCall[], about: string): Promise<boolean> {
    setBusy(true)
    const isLogged = await logCalls(calls, { about, done: t('food.addedTo', { meal: name }) }, t)
    setBusy(false)
    if (isLogged && isEnd) {
      addFood.close()
      goHome(date)
    } else if (isLogged) onDone?.()
    return isLogged
  }

  return { label: t('food.logTo', { meal: name }), isBusy, log }
}
