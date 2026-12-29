import { sumsText } from '@/components/food'
import type { DiaryDay } from '@/contracts/diary'
import type { Entry } from '@/contracts/diaryEntries'
import type { MacroTargets } from '@/domain/targets'
import type { T } from '@/i18n'
import { tidyName } from '@/page/format/foodName'
import type { Fmt } from '@/page/format/format'
import { leastText } from '@/page/format/leastText'
import { entryAmount } from '@/features/today/meals/entryAmount'

interface Day {
  title: string
  day: DiaryDay
  targets: MacroTargets | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A day for a message or a note.
export function dayText({ title, day, targets }: Day, t: T, fmt: Fmt): string {
  const { energy, protein, carbohydrate, fat } = targets ?? {}
  const goal = sumsText({ energy, protein, carbohydrate, fat }, t, fmt)
  const note = day.day.note?.trim()
  const drinks = { name: t('today.drinks'), entries: day.drinks.entries }
  const meals = [...day.meals, drinks].filter(({ entries }) => entries.length > 0)
  const { totals, flags } = day.totals
  return [
    title,
    sumsText(totals, t, fmt, flags),
    ...(goal ? [t('today.share.target', { sums: goal })] : []),
    ...meals.flatMap(({ name, entries }) => ['', name, ...entries.map((entry) => entryText(entry, t, fmt))]),
    ...(note ? ['', note] : []),
  ].join('\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function entryText(entry: Entry, t: T, fmt: Fmt): string {
  const food = `${entryAmount(entry, t, fmt)} ${tidyName(entry.name)}`.trim()
  const { nutrients, nutrientFlags } = entry
  if (nutrients.energy === undefined) return food
  return `${food}, ${leastText(fmt.energy(nutrients.energy), nutrientFlags.energy, t)}`
}
