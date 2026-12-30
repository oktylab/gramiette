'use client'
import Link from 'next/link'
import type { ComponentProps, MouseEvent, ReactElement } from 'react'
import { openPage, setAddress } from '@/page/address/openPage'

interface PageLinkProps extends ComponentProps<'a'> {
  href: string
  replace?: boolean
}

export function PageLink({ href, replace = false, onClick, ...rest }: PageLinkProps): ReactElement {
  if (href.startsWith('/welcome')) return <Link href={href} onClick={onClick} {...rest} />
  function open(event: MouseEvent<HTMLAnchorElement>): void {
    onClick?.(event)
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    if (replace) setAddress(href)
    else openPage(href)
  }
  return <a href={href} onClick={open} {...rest} />
}
