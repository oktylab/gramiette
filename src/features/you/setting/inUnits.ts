import type { AutoSpec, NumberSpec, Spec } from '@/config/settings/define'
import type { Fmt } from '@/page/format/makeFormat'

const TEN = 10

const MICRO = 1e6

const DIGITS = 3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function shown({ digits = DIGITS, show = 1 }: NumberSpec | AutoSpec, value: number): number {
  const parts = TEN ** digits
  return Math.round(value * show * parts) / parts
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stored({ whole, show = 1, min, max }: NumberSpec | AutoSpec, value: number): number {
  const parts = whole ? 1 : MICRO
  return Math.min(max, Math.max(min, Math.round((value / show) * parts) / parts))
}

export const digitsOf = (spec: NumberSpec | AutoSpec): number =>
  spec.digits ?? (String(shown(spec, spec.step)).split('.')[1] ?? '').length
