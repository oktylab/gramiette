'use client'
import { type MouseEvent, type ReactElement, useEffect, useState } from 'react'
import { Icon } from '@/components/ui'
import { setAddress } from '@/page/address/openPage'
import { usePath } from '@/page/address/usePath'
import { addFood } from '@/page/app/addFood'
import { isTextField } from '@/page/app/keyboard/focus'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import { useAddFood } from '@/page/app/useAddFood'
import { useApp } from '@/page/app/useApp'
import { toRoot } from '@/page/gestures/pages/goBack'
import { pageHistory } from '@/page/gestures/pages/PageHistory'
import { isRoot, isTask, tabOf } from '@/page/gestures/pages/tabs'
import { AddButton } from './AddButton'
import { RunningPill } from './RunningPill'

const TABS = [
  { href: '/', icon: 'house', label: 'tab.today' },
  { href: '/activity', icon: 'sneaker', label: 'tab.activity' },
  { href: '/progress', icon: 'chartBar', label: 'tab.progress' },
  { href: '/you', icon: 'person', label: 'tab.you' },
] as const

const NEXT_FIELD_MS = 60

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function TabBar(): ReactElement {
  const { t } = useApp()
  const path = usePath()
  const isTyping = useTyping()
  const isAway = isTyping || isTask(path)
  const isAdding = useAddFood() !== null
  const home = isRoot(path) ? path : (pageHistory.rootBehind() ?? tabOf(path))
  const lit = isAdding || isTask(path) ? -1 : TABS.findIndex(({ href }) => href === home)

  function open(event: MouseEvent, href: string): void {
    event.preventDefault()
    addFood.close()
    if (isAdding && path === href) return
    if (path === href) {
      if (window.location.search) toRoot(href)
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' })
      return
    }
    setAddress(href)
  }

  return (
    <>
      {!isAway && path !== '/activity' && <RunningPill />}
      <nav id="bar" className={isAway ? 'away' : undefined} inert={isAway} aria-label={t('tab.main')}>
        <div className="tabs">
          {lit >= 0 && <span className="tabs-on" style={{ '--at': lit }} />}
          {TABS.map(({ href, icon, label }, i) => (
            <a
              key={href}
              href={href}
              className={i === lit ? 'tab on' : 'tab'}
              aria-label={t(label)}
              aria-current={path === href ? 'page' : undefined}
              onClick={(event) => open(event, href)}
            >
              <Icon name={icon} fill={i === lit} />
            </a>
          ))}
        </div>
        <AddButton path={path} isOn={isAdding} />
      </nav>
    </>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useTyping(): boolean {
  const [isTyping, setIsTyping] = useState(false)
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return
    const check = (): void => setIsTyping(isTextField(document.activeElement))
    const checkSoon = (): void => void window.setTimeout(check, NEXT_FIELD_MS)
    document.addEventListener('focusin', check)
    document.addEventListener('focusout', checkSoon)
    return () => {
      document.removeEventListener('focusin', check)
      document.removeEventListener('focusout', checkSoon)
    }
  }, [])
  return isTyping
}
