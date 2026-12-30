import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'
import { leastSign } from '@/page/format/amountText'

interface LeastTextProps {
  text: string
  isLeast: boolean | undefined
  within?: (text: string) => string
}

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
