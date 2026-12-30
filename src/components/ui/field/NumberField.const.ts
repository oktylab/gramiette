// In a row beside its name, in a field under its name, as the main number of a sheet, or between a minus and a plus.
export const LOOKS = { row: 'val numf', wide: 'numf', large: 'numf large', step: 'numf step' } as const
// Those that a finger or a button changes roll to the next number.
export const ROLLS: ReadonlySet<string> = new Set(['large', 'step'])
