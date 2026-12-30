import type { TargetCorrection } from '@/contracts/profile'
import { targets, type TargetsInput } from '@/contracts/targets'
import { MACRO_CODES } from '@/domain/nutrients'
import type { MacroTargets } from '@/domain/targets'
import { invalidate } from '@/page/api/invalidate'
import { ask } from '@/page/api/request'
import { errorText } from '@/page/format/errorText'
import { toast, undoAction } from './toasts'
import type { App } from './useApp'

type Words = Pick<App, 't' | 'fmt'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tellCorrection(
  { isOwn, to, from }: TargetCorrection,
  words: Words,
  undoFacts: () => Promise<boolean>,
): void {
  const { t } = words
  const news = newsOf(from.targets, to.targets, words)
  if (isOwn)
    return toast(t('target.stays'), { action: { label: t('target.use', { v: news.v }), run: () => void put(to, t) } })
  const undo = async (): Promise<void> => {
    if (await undoFacts()) await put(from, t)
  }
  toast(news.text, { about: news.about, action: undoAction(t, () => void undo()) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function put(body: TargetsInput, t: App['t']): Promise<void> {
  try {
    await ask(targets.save, { body })
  } catch (error) {
    toast(errorText(error, t), { bad: true })
  }
  invalidate(targets)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function newsOf(
  before: MacroTargets,
  after: MacroTargets,
  { t, fmt }: Words,
): { about?: string; text: string; v: string } {
  if (after.energy !== undefined && after.energy !== before.energy) {
    const v = fmt.energy(after.energy)
    return { about: t('target.aDay', { v }), text: t('target.new'), v }
  }
  const key = MACRO_CODES.find((name) => after[name] !== before[name])
  if (!key) return { text: t('target.changed'), v: '' }
  const v = fmt.grams(after[key] ?? 0)
  return { about: t('target.macro.aDay', { name: t(`nutrient.${key}`), v }), text: t('target.new'), v }
}
