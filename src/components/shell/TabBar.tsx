'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type MouseEvent, type ReactElement, useState } from 'react'
import { Icon } from '@/components/ui'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { addFood } from '@/page/app/add/addFood'
import { useAddFood } from '@/page/app/add/useAddFood'
import { useApp } from '@/page/app/useApp'
import { toRoot } from '@/page/gestures/pages/goBack'
import { pageHistory } from '@/page/gestures/pages/PageHistory'
import { isRoot, isTask, tabOf } from '@/page/gestures/pages/tabs'
import { AddButton } from './AddButton'
import { RunningPill } from './RunningPill'
import { useTyping } from './useTyping'
import { TABS } from './TabBar.const'

// Four places by picture, the open one filled, and adding beside them. It steps aside for the keyboard, and on a page that
// is one task with an end of its own.
export function TabBar(): ReactElement {
  const { t } = useApp()
  const path = usePathname()
  const router = useRouter()
  const isTyping = useTyping()
  const isAway = isTyping || isTask(path)
  // A tap fills its picture at once, because the page behind it can take a moment.
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null)
  if (tapped && tapped.from !== path) setTapped(null)
  const isAdding = useAddFood() !== null
  // a page that several places lead to belongs to the one somebody came from
  const home = isRoot(path) ? path : (pageHistory.rootBehind() ?? tabOf(path))
  const lit = isAdding || isTask(path) ? -1 : TABS.findIndex(({ href }) => href === (tapped?.href ?? home))

  function open(event: MouseEvent, href: string): void {
    addFood.close()
    // the page under the sheet is there already, as it was
    if (isAdding && path === href) return event.preventDefault()
    if (path === href) {
      event.preventDefault()
      // a tab means its first page: this day, and not the one activity that was opened
      if (window.location.search) toRoot(router, href)
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
      return
    }
    setTapped({ href, from: path })
  }

  return (
    <>
      {!isAway && path !== '/activity' && <RunningPill />}
      <nav id="bar" className={isAway ? 'away' : undefined} inert={isAway} aria-label={t('tab.main')}>
        <div className="tabs">
          {lit >= 0 && <span className="tabs-on" style={{ '--at': lit }} />}
          {TABS.map(({ href, icon, label }, i) => (
            // Tabs lie beside each other: one takes the place of the other, and Back does not walk through them.
            <Link
              key={href}
              href={href}
              replace
              className={i === lit ? 'tab on' : 'tab'}
              aria-label={t(label)}
              aria-current={path === href ? 'page' : undefined}
              onClick={(event) => open(event, href)}
            >
              <Icon name={icon} fill={i === lit} />
            </Link>
          ))}
        </div>
        <AddButton path={path} isOn={isAdding} />
      </nav>
    </>
  )
}
