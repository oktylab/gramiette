'use client'
import type { MouseEvent, ReactElement } from 'react'
import { UiIcon } from '@/frontend/components/ui'
import { setAddress } from '@/frontend/services/navigation/navigationOpenPage'
import { useAppPath } from '@/frontend/hooks/app/useAppPath'
import { foodAdding } from '@/frontend/services/foods/FoodAdding'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'
import { SHELL_BAR_LOOK, SHELL_TABS } from '@/frontend/features/shell/config/shellTabs'
import { useShellTyping } from '@/frontend/features/shell/hooks/useShellTyping'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { useFoodAdding } from '@/frontend/hooks/foods/log/useFoodAdding'
import { useApp } from '@/frontend/hooks/app/useApp'
import { toRoot } from '@/frontend/services/navigation/navigationGoBack'
import { navigationPageHistory } from '@/frontend/services/navigation/NavigationPageHistory'
import { isRoot, isTask, tabOf } from '@/frontend/utils/gestures/gestureTabs'
import { ShellAddButton } from './ShellAddButton'
import { ShellRunningPill } from './ShellRunningPill'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ShellTabBarProps {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ShellTabBar(_props: ShellTabBarProps): ReactElement {
  const { t } = useApp()
  const path = useAppPath()
  const isTyping = useShellTyping()
  const isAway = isTyping || isTask(path)
  const isAdding = useFoodAdding() !== null
  const home = isRoot(path) ? path : (navigationPageHistory.rootBehind() ?? tabOf(path))
  const lit = isAdding || isTask(path) ? -1 : SHELL_TABS.findIndex(({ href }) => href === home)

  function open(event: MouseEvent, href: string): void {
    event.preventDefault()
    foodAdding.close()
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
      {!isAway && path !== '/activity' && <ShellRunningPill />}
      <nav id="bar" className={SHELL_BAR_LOOK} inert={isAway} aria-label={t('tab.main')}>
        <div className="pointer-events-auto relative grid auto-cols-[minmax(0,62px)] grid-flow-col rounded-pill bg-float p-5 shadow-float contrast-more:outline contrast-more:outline-label-3 wide:auto-cols-50 wide:grid-flow-row wide:auto-rows-[min(56px,17dvh)]">
          {lit >= 0 && (
            <span
              className="absolute inset-y-5 left-5 w-[calc((100%-10px)/4)] translate-x-[calc(var(--at)*100%)] rounded-pill bg-label/11 transition-[translate] duration-med ease-soft wide:right-5 wide:bottom-auto wide:h-[calc((100%-10px)/4)] wide:w-auto wide:translate-x-0 wide:translate-y-[calc(var(--at)*100%)]"
              style={{ '--at': lit }}
            />
          )}
          {SHELL_TABS.map(({ href, icon, label }, i) => (
            <a
              key={href}
              href={href}
              className={uiLooks(
                'z-1 grid place-items-center text-[min(1.625rem,32px)]',
                i === lit ? 'text-label' : 'text-label-2',
              )}
              data-press="now"
              aria-label={t(label)}
              aria-current={path === href ? 'page' : undefined}
              onClick={(event) => open(event, href)}
            >
              <UiIcon name={icon} isFilled={i === lit} />
            </a>
          ))}
        </div>
        <ShellAddButton path={path} isOn={isAdding} />
      </nav>
    </>
  )
}
