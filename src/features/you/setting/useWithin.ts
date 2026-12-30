import { useApp } from '@/page/app/useApp'

interface Limits {
  min: number
  max: number
  words: [min: string, max: string]
  isOptional?: boolean
}

export function useWithin({ min, max, words, isOptional = false }: Limits): (value: number | null) => string | null {
  const { t } = useApp()
  return (value) => {
    const isFine = value === null ? isOptional : value >= min && value <= max
    return isFine ? null : t('you.range.error', { min: words[0], max: words[1] })
  }
}
