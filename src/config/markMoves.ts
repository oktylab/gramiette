// The ways the mark can move while somebody waits.
export const MARK_MOVES = [
  'whip',
  'swing',
  'wheel',
  'pour',
  'weight',
  'wave',
  'fan',
  'somersault',
  'drip',
  'orbit',
  'knock',
] as const
export type MarkMove = (typeof MARK_MOVES)[number]
