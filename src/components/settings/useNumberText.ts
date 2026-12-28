import type { AutoSpec, NumberSpec } from '@/config/settings/define'
import { useApp } from '@/page/app/useApp'
import { digitsOf, shown } from './registry'

interface NumberText {
  unit: (spec: NumberSpec | AutoSpec) => string | undefined
  /** 13 %, 7 days, 1,500 kcal */
  text: (spec: NumberSpec | AutoSpec, value: number) => string
}

const NO_BREAK = '\u00a0'

// A setting's number and unit in the person's language.
export function useNumberText(): NumberText {
  const { t, fmt } = useApp()
  const unit: NumberText['unit'] = (spec) => (spec.unit === 'days' ? t('you.unit.days') : spec.unit)
  const text: NumberText['text'] = (spec, value) =>
    [fmt.num(shown(spec, value), digitsOf(spec)), unit(spec)].filter(Boolean).join(NO_BREAK)
  return { unit, text }
}
