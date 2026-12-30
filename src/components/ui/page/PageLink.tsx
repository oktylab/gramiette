'use client'
import Link from 'next/link'
import type { ComponentProps, MouseEvent, ReactElement } from 'react'
import { openPage, setAddress } from '@/page/address/address'

interface PageLinkProps extends ComponentProps<'a'> {
  href: string
  /** takes the place of this page, so that Back does not return to it */
  replace?: boolean
}

// A link to another page of the app.
export function PageLink({ href, replace = false, onClick, ...rest }: PageLinkProps): ReactElement {
  // the setup stands outside of the app, with a frame of its own
  if (href.startsWith('/welcome')) return <Link href={href} onClick={onClick} {...rest} />
  function open(event: MouseEvent<HTMLAnchorElement>): void {
    onClick?.(event)
    // a tab of its own, for whoever has the app in a browser
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    if (replace) setAddress(href)
    else openPage(href)
  }
  return <a href={href} onClick={open} {...rest} />
}
