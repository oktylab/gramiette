'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type MouseEvent, type ReactNode, useState } from 'react'
import { Icon } from '@/components/ui'
import { reducedMotion } from '@/page/app/LessMotion'
import { useApp } from '@/page/app/useApp'
import { setAddress } from '@/page/gestures/address'
import { isTask, tabOf, tabViews } from '@/page/gestures/tabs'
import { AddButton } from './AddButton'
import { RunningPill } from './RunningPill'
import { useTyping } from './useTyping'

const TABS = [
  { href: '/', icon: 'house', label: 'tab.today' },
  { href: '/activity', icon: 'run', label: 'tab.activity' },
  { href: '/progress', icon: 'chartLine', label: 'tab.progress' },
  { href: '/you', icon: 'person', label: 'tab.you' },
] as const

// Four places, and adding beside them, because that is an action. It steps aside for the keyboard, and on a page that is
// one task with an end of its own.
export function TabBar(): ReactNode {
  const { t } = useApp()
  const path = usePathname()
  const router = useRouter()
  const isTyping = useTyping()
  const isAway = isTyping || isTask(path)
  // A tap moves the light at once, because the page behind it can take a moment.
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
      <div id="bar" className={isAway ? 'away' : undefined} inert={isAway}>
        <nav id="tabbar" aria-label={t('tab.main')} style={{ '--i': Math.max(0, lit) }}>
          {lit >= 0 && <i className="tab-pill" aria-hidden="true" />}
          {TABS.map(({ href, icon, label }, i) => (
            // Tabs lie beside each other: one takes the place of the other, and Back does not walk through them.
            <Link
              key={href}
              href={href}
              replace
              className={i === lit ? 'on' : ''}
              aria-current={path === href ? 'page' : undefined}
              onClick={(event) => open(event, href)}
            >
              <Icon name={icon} fill={i === lit} />
              <span>{t(label)}</span>
            </Link>
          ))}
        </nav>
        <AddButton path={path} />
      </div>
    </>
  )
}
