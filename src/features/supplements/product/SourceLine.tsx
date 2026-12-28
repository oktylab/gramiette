'use client'
import type { ReactElement } from 'react'
import type { Supplement } from '@/contracts/supplements'
import { useApp } from '@/page/app/useApp'

interface SourceLineProps {
  supplement: Supplement
}

export function SourceLine({ supplement }: SourceLineProps): ReactElement {
  const { t } = useApp()
  const { source, sourceUrl, attribution, license } = supplement
  const name = sourceUrl ? (
    <a href={sourceUrl} target="_blank" rel="noreferrer noopener">
      {attribution}
    </a>
  ) : (
    attribution
  )
  return (
    <p className="small muted">
      {source === 'user' && !sourceUrl ? t('supplements.yourLabel') : name}
      {source !== 'user' && `, ${license}`}
    </p>
  )
}
