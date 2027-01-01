import type { ProfileInput } from '@/shared/schemas/profile/profile'
import type { T } from '@/shared/i18n/language/translator'
import type { YouFigure, YouText } from '@/frontend/features/you/schemas/youSettings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function typedText(setting: YouText | YouFigure): string | null {
  if (setting.kind === 'text') return setting.value || null
  return setting.value === null ? null : setting.text(setting.value)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function typedProblem(setting: YouText | YouFigure, value: string | number | null, t: T): string | null {
  if (setting.kind === 'text') return null
  const { min, max, text, canBeEmpty = false } = setting
  const isFine = typeof value === 'number' ? value >= min && value <= max : canBeEmpty
  return isFine ? null : t('you.range.error', { min: text(min), max: text(max) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function typedChange(setting: YouText | YouFigure, value: string | number | null): ProfileInput | null {
  if (value === setting.value) return null
  if (setting.kind === 'text') return typeof value === 'string' ? setting.saves(value) : null
  return typeof value === 'string' ? null : setting.saves(value)
}
