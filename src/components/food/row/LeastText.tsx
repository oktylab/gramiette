import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { leastSign } from '@/page/format/leastText'

interface LeastTextProps {
  /** the number, with its unit where it has one */
  text: string
  /** something in the sum does not say how much it has */
  isLeast: boolean | undefined
  /** the words around it */
  within?: (text: string) => string
}

// "70+ g": the least it can be. A screen reader says it in words.
export function LeastText({ text, isLeast, within = (only) => only }: LeastTextProps): ReactElement {
  const { t } = useApp()
  if (!isLeast) return <>{within(text)}</>
  return (
    <>
      <span aria-hidden="true">{within(leastSign(text))}</span>
      <span className="sr-only">{within(t('common.atLeast', { v: text }))}</span>
    </>
  )
}
