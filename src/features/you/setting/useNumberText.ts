import type { AutoSpec, NumberSpec } from '@/config/settings/define'
import { useApp } from '@/page/app/useApp'
import { digitsOf, shown } from './inUnits'

const NO_BREAK = '\u00a0'

interface NumberText {
  unit: (spec: NumberSpec | AutoSpec) => string | undefined
  text: (spec: NumberSpec | AutoSpec, value: number) => string
}

export function useNumberText(): NumberText {
  const { t, fmt } = useApp()
  const unit: NumberText['unit'] = (spec) => (spec.unit === 'days' ? t('you.unit.days') : spec.unit)
  const text: NumberText['text'] = (spec, value) =>
    [fmt.num(shown(spec, value), digitsOf(spec)), unit(spec)].filter(Boolean).join(NO_BREAK)
  return { unit, text }
}
