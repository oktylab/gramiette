// Always in this order.
export const MACRO_CODES = ['protein', 'carbohydrate', 'fat'] as const
export type MacroCode = (typeof MACRO_CODES)[number]

// kcal in a gram, as every label counts them.
export const KCAL_PER_G: Record<MacroCode, number> = { protein: 4, carbohydrate: 4, fat: 9 }
