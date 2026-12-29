'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Fragment, type MouseEvent, type ReactElement, useState } from 'react'
import { Icon } from '@/components/ui'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { useApp } from '@/page/app/useApp'
import { setAddress } from '@/page/gestures/pages/address'
import { isTask, tabOf, tabViews } from '@/page/gestures/pages/tabs'
import { AddButton } from './AddButton'
import { RunningPill } from './RunningPill'
import { useTyping } from './useTyping'
import { TABS } from './TabBar.const'

// Four places and adding in the middle of them, as pictures alone: the place that is open is the filled one. It steps aside for the keyboard, and on a page that is
// one task with an end of its own.
export function TabBar(): ReactElement {
  const { t } = useApp()
  const path = usePathname()
  const router = useRouter()
  const isTyping = useTyping()
  const isAway = isTyping || isTask(path)
  // A tap fills its picture at once, because the page behind it can take a moment.
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null)
  if (tapped && tapped.from !== path) setTapped(null)
  const lit = TABS.findIndex(({ href }) => href === (tapped?.href ?? tabOf(path)))

  function open(event: MouseEvent, href: string): void {
    if (path === href) {
      event.preventDefault()
      // that tab always means this day
      if (href === '/') setAddress(href)
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
      return
    }
    setTapped({ href, from: path })
    const left = tabViews.hrefOf(href)
    if (left === href) return
    event.preventDefault()
    router.replace(left)
  }

  return (
    <>
      {!isAway && path !== '/activity' && <RunningPill />}
      <nav id="bar" className={isAway ? 'away' : undefined} inert={isAway} aria-label={t('tab.main')}>
        {TABS.map(({ href, icon, label }, i) => (
          <Fragment key={href}>
            {i === TABS.length / 2 && <AddButton path={path} />}
            {/* Tabs lie beside each other: one takes the place of the other, and Back does not walk through them. */}
            <Link
              href={href}
              replace
              className="tab"
              aria-label={t(label)}
              aria-current={path === href ? 'page' : undefined}
              onClick={(event) => open(event, href)}
            >
              <Icon name={icon} fill={i === lit} />
            </Link>
          </Fragment>
        ))}
      </nav>
    </>
  )
}
