import type { AutoSpec, NumberSpec, Spec, Specs } from '@/config/settings/define'
import type { Fmt } from '@/page/format/format'

export type SettingValue = string | number | boolean | null
export type SettingValues = Record<string, SettingValue>

// A table of settings, whichever it is.
export interface Registry {
  specs: Specs
  keys: string[]
  defaults: object
}

// The name of a setting, of one of its options, or of a group.
export type Words = (key: string, option?: string) => string

const TEN = 10
const MICRO = 1e6
const DIGITS = 3

export const isChanged = ({ specs }: Registry, values: SettingValues, key: string): boolean =>
  values[key] !== specs[key]?.default

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// ml as fl oz for who reads imperial units.
export function inUnits<S extends Spec>(spec: S, fmt: Fmt): S {
  if (!('unit' in spec) || spec.unit !== 'ml' || fmt.volumeUnit === 'ml') return spec
  const oz = fmt.toMl(1)
  return {
    ...spec,
    unit: fmt.volumeUnit,
    show: 1 / oz,
    digits: 0,
    step: Math.max(1, Math.round(spec.step / oz)) * oz,
    min: Math.ceil(spec.min / oz) * oz,
    max: Math.floor(spec.max / oz) * oz,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What is stored as 0.13 is shown as 13 %.
export function shown({ digits = DIGITS, show = 1 }: NumberSpec | AutoSpec, value: number): number {
  const parts = TEN ** digits
  return Math.round(value * show * parts) / parts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way back, within the limits.
export function stored({ whole, show = 1, min, max }: NumberSpec | AutoSpec, value: number): number {
  const parts = whole ? 1 : MICRO
  return Math.min(max, Math.max(min, Math.round((value / show) * parts) / parts))
}

// As many decimals as its step can make.
export const digitsOf = (spec: NumberSpec | AutoSpec): number =>
  spec.digits ?? (String(shown(spec, spec.step)).split('.')[1] ?? '').length
