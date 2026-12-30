import { useEffect, useRef } from 'react'
import type { SourceInfo } from '@/config/foodSources'
import { foods } from '@/contracts/foods'
import { sources } from '@/contracts/sources'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { useSave } from '@/page/api/useSave'
import { usePrefs } from '@/page/app/prefs/usePrefs'
import { useApp } from '@/page/app/useApp'

export interface FoodSources {
  isOn: (source: SourceInfo) => boolean
  turn: (source: SourceInfo, on: boolean) => Promise<void>
}

export function useFoodSources(): FoodSources {
  const { user } = useApp()
  const change = usePrefs()
  const { save } = useSave()
  const chosen = user.settings.foodSources
  const newest = useRef(chosen)
  useEffect(() => {
    newest.current = chosen
  }, [chosen])
  const put = (id: string, on: boolean): Promise<boolean> =>
    change({ settings: { foodSources: { ...newest.current, [id]: on } } })

  async function turn({ id, country }: SourceInfo, on: boolean): Promise<void> {
    if (!(await put(id, on))) return
    if (on && country) {
      try {
        await ask(sources.bring, {})
      } catch (error) {
        await put(id, false)
        throw error
      }
    }
    invalidate(foods)
  }

  return {
    isOn: ({ id, on }) => chosen[id] ?? on,
    turn: (source, on) => save(() => turn(source, on)),
  }
}
