import type { TargetCorrection } from '@/contracts/profile'
import { targets, type TargetsInput } from '@/contracts/targets'
import type { MacroTargets } from '@/domain/targets'
import { ask, invalidate } from '@/page/api/ask'
import { errorText } from '@/page/format/errorText'
import { toast, undoAction } from './toasts'
import type { App } from './useApp'

type Words = Pick<App, 't' | 'fmt'>

const MACROS = ['protein', 'carbohydrate', 'fat'] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Says the new target once a fact was corrected, with a way back. One that was typed by hand stays, and the new number is
// offered.
export function tellCorrection(
  { isOwn, to, from }: TargetCorrection,
  words: Words,
  undoFacts: () => Promise<boolean>,
): void {
  const { t } = words
  const before = from[0]?.targets
  const after = to[0]?.targets
  if (!before || !after) return
  const news = newsOf(before, after, words)
  if (isOwn)
    return toast(t('target.stays'), { action: { label: t('target.use', { v: news.v }), run: () => void put(to, t) } })
  const undo = async (): Promise<void> => {
    if (await undoFacts()) await put(from, t)
  }
  toast(news.text, { about: news.about, action: undoAction(t, () => void undo()) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function put(rows: TargetsInput[], t: App['t']): Promise<void> {
  try {
    for (const body of rows) await ask(targets.save, { body })
  } catch (error) {
    toast(errorText(error, t), { bad: true })
  }
  invalidate(targets)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The calories, and where those stay the first macro that moved.
function newsOf(
  before: MacroTargets,
  after: MacroTargets,
  { t, fmt }: Words,
): { about?: string; text: string; v: string } {
  if (after.energy !== undefined && after.energy !== before.energy) {
    const v = fmt.energy(after.energy)
    return { about: t('target.aDay', { v }), text: t('target.new'), v }
  }
  const key = MACROS.find((name) => after[name] !== before[name])
  if (!key) return { text: t('target.changed'), v: '' }
  const v = fmt.grams(after[key] ?? 0)
  return { about: t('target.macro.aDay', { name: t(`nutrient.${key}`), v }), text: t('target.new'), v }
}
