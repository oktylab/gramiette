import Link from 'next/link'
import type { ComponentProps, MouseEvent, ReactElement } from 'react'
import { openPage, setAddress } from '@/frontend/services/navigation/navigationOpenPage'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface UiPageLinkProps extends Omit<ComponentProps<'a'>, 'onMouseEnter' | 'onTouchStart'> {
  href: string
  isReplacing?: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function UiPageLink({ href, isReplacing = false, onClick, ...rest }: UiPageLinkProps): ReactElement {
  if (!href.startsWith('/')) return <a {...rest} onClick={onClick} href={href} target="_blank" rel="noreferrer" />
  if (href.startsWith('/welcome')) return <Link href={href} onClick={(event) => onClick?.(event)} {...rest} />
  function open(event: MouseEvent<HTMLAnchorElement>): void {
    onClick?.(event)
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    if (isReplacing) setAddress(href)
    else openPage(href)
  }
  return <a href={href} onClick={open} {...rest} />
}
