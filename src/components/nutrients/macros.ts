import { MACRO_CODES, type MacroCode } from '@/domain/nutrients'

export const MACRO_COLOR: Record<MacroCode, string> = {
  protein: 'var(--protein)',
  carbohydrate: 'var(--carbs)',
  fat: 'var(--fat)',
}

export const MACROS = MACRO_CODES.map((code) => ({ code, color: MACRO_COLOR[code] }))
