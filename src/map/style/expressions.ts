import type { ExpressionSpecification } from 'maplibre-gl'

export const FIRST_NAME = 'street-names'

export const KEPT = 'kept'

export const isOneOf = (names: string[]): ExpressionSpecification => ['match', ['get', 'class'], names, true, false]

export const byZoom = (...stops: number[]): ExpressionSpecification => [
  'interpolate',
  ['exponential', 1.6],
  ['zoom'],
  ...stops,
]

export const shownIf = (percent: number): 'visible' | 'none' => (percent > 0 ? 'visible' : 'none')
