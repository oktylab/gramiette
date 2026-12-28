import { todayLayout } from '@/config/todayLayout'
import { diary } from '@/contracts/diary'
import type { User } from '@/contracts/profile'
import { targets as targetsOf } from '@/contracts/targets'
import { addDays } from '@/domain/days'
import type { MacroTargets } from '@/domain/targets'
import type { T } from '@/i18n'
import { ask } from '@/page/api/ask'
import { localISO } from '@/page/format/days'
import type { Fmt } from '@/page/format/format'
import { callNative, hasPlugin } from './native'

interface Face {
  big: string
  word: string
  line: string
}

interface Eaten {
  energy?: number
  protein?: number
  water: number
}

interface Shown {
  /** false for who keeps calories off the screen: protein comes first then */
  calories: boolean
  t: T
  fmt: Fmt
}

export const widgetAvailable = (): boolean => hasPlugin('Widget')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function widgetFace(eaten: Eaten, targets: MacroTargets | null, { calories, t, fmt }: Shown): Face {
  const of = (amount: string, goal: string | null): string => (goal ? t('today.vOf', { v: amount, goal }) : amount)
  const protein = `${fmt.num(eaten.protein ?? 0, 0)} g`
  if (!calories) {
    const water = of(fmt.litres(eaten.water), targets?.water ? fmt.litres(targets.water) : null)
    return { big: protein, word: t('nutrient.protein'), line: water }
  }
  const proteinOf = of(protein, targets?.protein ? `${fmt.num(targets.protein, 0)} g` : null)
  const { energy = 0 } = eaten
  const unit = fmt.energyUnit
  if (targets?.energy === undefined)
    return { big: fmt.energyNum(energy), word: t('today.eaten', { unit }), line: proteinOf }
  const left = targets.energy - energy
  return {
    big: fmt.energyNum(Math.abs(left)),
    word: t(left < 0 ? 'today.over' : 'today.left', { unit }),
    line: `${t('nutrient.protein')} ${proteinOf}`,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function dayEnds(now: Date, dayStartHour = 0): number {
  const end = new Date(now)
  end.setHours(dayStartHour, 0, 0, 0)
  if (end <= now) end.setDate(end.getDate() + 1)
  return end.getTime()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The widget cannot count: it gets finished texts for now and for the empty day that follows, and the moment one turns
// into the other.
export async function syncWidget({ settings }: User, t: T, fmt: Fmt): Promise<void> {
  if (!widgetAvailable()) return
  const today = localISO()
  const targetsOn = async (date: string): Promise<MacroTargets | null> =>
    (await ask(targetsOf.get, { query: { date } })).current
  try {
    // tomorrow can be a training day, with a target of its own
    const [day, targets, tomorrow] = await Promise.all([
      ask(diary.day, { params: { date: today } }),
      targetsOn(today),
      targetsOn(addDays(today, 1)),
    ])
    const shown = { calories: !todayLayout(settings.today).hidden.includes('calories'), t, fmt }
    const { energy, protein } = day.totals.combined.totals
    await callNative('Widget', 'show', {
      until: dayEnds(new Date(), settings.dayStartHour),
      day: widgetFace({ energy, protein, water: day.drinks.ml }, targets, shown),
      next: widgetFace({ water: 0 }, tomorrow, shown),
      add: t('tab.add'),
      scan: t('widget.scan'),
    })
  } catch {
    // the widget keeps what it had; the next change tries again
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The page a button of the widget asked for, if one did.
export async function openedFor(): Promise<string | undefined> {
  if (!widgetAvailable()) return undefined
  return (await callNative<{ path?: string }>('Widget', 'opened')).path
}
