import { type ReactElement, type ReactNode, useRef } from 'react'
import { UiHeader, UiWaiting } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { YouMarkedRow } from './YouMarkedRow'
import { YOU_PAGES, type YouPage, type YouPageAbout } from '@/frontend/features/you/config/youPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSettingsPageProps {
  id: YouPage
  children: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function YouSettingsPage({ id, children }: YouSettingsPageProps): ReactElement {
  const { t } = useApp()
  const page = useRef<HTMLDivElement>(null)
  const { title, up }: YouPageAbout = YOU_PAGES[id]
  return (
    <div ref={page} className="mx-auto max-w-620 **:data-found:animate-found">
      <UiHeader title={t(title)} back={{ label: t('common.back'), to: up ? `/settings/${up}` : '/you' }} />
      <UiWaiting>
        {children}
        <YouMarkedRow page={page} />
      </UiWaiting>
    </div>
  )
}
