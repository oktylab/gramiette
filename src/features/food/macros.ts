export const MACROS = [
  { key: 'protein', color: 'var(--protein)' },
  { key: 'carbohydrate', color: 'var(--carbs)' },
  { key: 'fat', color: 'var(--fat)' },
] as const

export type MacroCode = (typeof MACROS)[number]['key']
