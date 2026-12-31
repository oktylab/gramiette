import { diary } from '@/shared/schemas/diary/diary'
import type { User } from '@/shared/schemas/profile/profile'
import { targets as targetsOf, type MacroTargets } from '@/shared/schemas/energy/targets'
import { addDays } from '@/shared/utils/days'
import type { T } from '@/shared/i18n/language/translator'
import { ask } from '@/frontend/services/api/apiRequest'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'
import { callNative, hasPlugin } from '@/frontend/services/phone/phoneBridge'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Face {
  big: string
  word: string
  line: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Eaten {
  energy?: number | undefined
  protein?: number | undefined
  water: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Shown {
  calories: boolean
  t: T
  fmt: FormatFmt
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export async function syncWidget({ settings }: User, t: T, fmt: FormatFmt): Promise<void> {
  if (!widgetAvailable()) return
  const today = clockCalendar.localISO()
  const targetsOn = async (date: string): Promise<MacroTargets | null> =>
    (await ask(targetsOf.get, { params: { date } })).current
  try {
    const [day, targets, tomorrow] = await Promise.all([
      ask(diary.get, { params: { date: today } }),
      targetsOn(today),
      targetsOn(addDays(today, 1)),
    ])
    const shown = { calories: settings.showCalories, t, fmt }
    const { energy, protein } = day.totals.totals
    await callNative('Widget', 'show', {
      until: dayEnds(new Date(), settings.dayStartHour),
      day: widgetFace({ energy, protein, water: day.drinks.ml }, targets, shown),
      next: widgetFace({ water: 0 }, tomorrow, shown),
      add: t('tab.add'),
      scan: t('widget.scan'),
    })
  } catch {}
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export async function openedFor(): Promise<string | undefined> {
  if (!widgetAvailable()) return undefined
  return (await callNative<{ path?: string }>('Widget', 'opened')).path
}
