import { useApp } from '@/page/app/useApp'
import { SAMPLE } from './useDecimalPoint.const'

// 81,4 in French: the sign that the person's language puts before the decimals.
export const useDecimalPoint = (): string => useApp().fmt.num(SAMPLE, 1).charAt(1)
