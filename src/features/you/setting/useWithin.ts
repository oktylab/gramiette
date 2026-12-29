import { useApp } from '@/page/app/useApp'

interface Limits {
  min: number
  max: number
  /** the two as the person reads them */
  words: [min: string, max: string]
  /** may be left empty */
  isOptional?: boolean
}

// Says what a number may be when it is not.
export function useWithin({ min, max, words, isOptional = false }: Limits): (value: number | null) => string | null {
  const { t } = useApp()
  return (value) => {
    const isFine = value === null ? isOptional : value >= min && value <= max
    return isFine ? null : t('you.range.error', { min: words[0], max: words[1] })
  }
}
