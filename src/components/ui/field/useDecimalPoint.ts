import { useApp } from '@/page/app/useApp'

const SAMPLE = 1.5

export const useDecimalPoint = (): string => useApp().fmt.num(SAMPLE, 1).charAt(1)
