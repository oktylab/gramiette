'use client'
import type { ReactElement } from 'react'
import { PageLink } from '@/components/ui/page/PageLink'
import { RowContent, type RowContentProps } from './RowContent'

interface RowProps extends RowContentProps {
  onClick?: () => void
  danger?: boolean
  href?: string
}

export function Row({ onClick, danger, href, ...content }: RowProps): ReactElement {
  const className = ['lrow', content.icon && 'has-i', (onClick || href) && 'tap', danger && 'danger']
    .filter(Boolean)
    .join(' ')
  const inner = <RowContent {...content} />
  if (href?.startsWith('/'))
    return (
      <PageLink className={className} href={href}>
        {inner}
      </PageLink>
    )
  if (href)
    return (
      <a className={className} href={href} target="_blank" rel="noreferrer">
        {inner}
      </a>
    )
  if (onClick)
    return (
      <button type="button" className={className} onClick={onClick}>
        {inner}
      </button>
    )
  return <div className={className}>{inner}</div>
}
