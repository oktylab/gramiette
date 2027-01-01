import type { TargetCorrection } from '@/shared/schemas/profile/profile'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { MACRO_CODES } from '@/shared/enums/nutrients'
import { noticeToasts } from './NoticeToasts'
import { noticeUndo } from './noticeUndo'
import type { App } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Words = Pick<App, 't' | 'fmt'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface CorrectionAnswers {
  take: () => void
  undo: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function noticeTellCorrection(
  { isOwn, to, from }: TargetCorrection,
  words: Words,
  { take, undo }: CorrectionAnswers,
): void {
  const { t } = words
  const { text, v, ...more } = newsOf(from.targets, to.targets, words)
  if (isOwn)
    return noticeToasts.show(t('target.stays'), {
      action: { label: t('target.use', { v }), run: take },
    })
  noticeToasts.show(text, { ...more, action: noticeUndo(t, undo) })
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
