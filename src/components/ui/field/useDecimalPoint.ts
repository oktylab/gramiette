import { useApp } from '@/page/app/useApp'

// 81,4 in French: the sign that the person's language puts before the decimals.
export const useDecimalPoint = (): string => useApp().fmt.num(1.5, 1).charAt(1)
